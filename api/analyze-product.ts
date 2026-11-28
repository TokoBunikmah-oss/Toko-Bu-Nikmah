import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const ALLOWED_CATEGORIES = [
  'Sembako',
  'Minuman',
  'Makanan',
  'Snack',
  'Perawatan Tubuh',
  'Perawatan Rumah',
  'Bumbu Dapur',
  'Frozen Food',
  'Kebutuhan Bayi',
  'ATK',
  'Pulsa & Token',
] as const;

const ALLOWED_UNITS = [
  'Pcs',
  'Kg',
  'Liter',
  'Dus',
  'Bungkus',
  'Botol',
  'Pack',
  'Sachet',
] as const;

export const config = {
  maxDuration: 30,
};

function parseDataUrl(dataUrl: string): { mimeType: string; base64Data: string } | null {
  const match = /^data:(image\/(?:jpeg|jpg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/i.exec(
    dataUrl.trim()
  );
  if (!match) return null;
  const mimeType = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
  return { mimeType, base64Data: match[2] };
}

interface ServerlessReq {
  method?: string;
  body?: unknown;
}

interface ServerlessRes {
  status: (code: number) => ServerlessRes;
  json: (data: unknown) => void;
  setHeader: (name: string, value: string) => void;
  end: (data?: string) => void;
}

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Metode tidak diizinkan.' });
    return;
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(500).json({
        error:
          'Kunci Gemini API (GEMINI_API_KEY) belum diatur pada Environment Variables / Secrets server.',
      });
      return;
    }

    let parsedBody: { imageDataUrl?: unknown; customCategories?: unknown } = {};
    if (typeof req.body === 'string') {
      try {
        parsedBody = JSON.parse(req.body) as { imageDataUrl?: unknown; customCategories?: unknown };
      } catch {
        res.status(400).json({ error: 'Payload JSON tidak valid.' });
        return;
      }
    } else if (req.body && typeof req.body === 'object') {
      parsedBody = req.body as { imageDataUrl?: unknown; customCategories?: unknown };
    }

    const imageDataUrl = parsedBody.imageDataUrl;
    if (typeof imageDataUrl !== 'string') {
      res.status(400).json({ error: 'Data foto produk tidak valid.' });
      return;
    }

    const parsedImage = parseDataUrl(imageDataUrl);
    if (!parsedImage) {
      res.status(400).json({
        error: 'Format foto tidak didukung. Gunakan foto JPG, PNG, atau WEBP.',
      });
      return;
    }

    const rawCustomCats = Array.isArray(parsedBody.customCategories)
      ? (parsedBody.customCategories as unknown[])
      : [];
    const mergedCategories: string[] = [...ALLOWED_CATEGORIES];
    for (const item of rawCustomCats) {
      if (mergedCategories.length >= 40) break;
      if (typeof item !== 'string') continue;
      const clean = item.trim().slice(0, 40);
      if (!clean) continue;
      if (!mergedCategories.some((c) => c.toLowerCase() === clean.toLowerCase())) {
        mergedCategories.push(clean);
      }
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const prompt = [
      'Kenali produk toko kelontong Indonesia pada foto ini dengan cepat dan akurat.',
      'Kembalikan JSON sesuai skema:',
      '- name: Merek + nama produk + varian + berat/isi bersih jika terlihat (contoh: "My Baby Minyak Telon Plus 60ml", "Deterjen Bubuk Rinso Anti Noda 770gr").',
      `- category: Pilih 1 dari [${mergedCategories.join(', ')}].`,
      `- unit: Pilih 1 dari [${ALLOWED_UNITS.join(', ')}].`,
      '- barcode: Angka barcode EAN/UPC jika terbaca jelas di foto, atau "" jika tidak terlihat.',
    ].join('\n');

    const callGemini = () =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: parsedImage.mimeType,
                data: parsedImage.base64Data,
              },
            },
            { text: prompt },
          ],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: {
                type: Type.STRING,
                description:
                  'Nama lengkap produk dengan merek, varian, dan berat/ukuran bersih.',
              },
              category: {
                type: Type.STRING,
                description: `Salah satu kategori: ${mergedCategories.join(', ')}.`,
              },
              unit: {
                type: Type.STRING,
                description:
                  'Salah satu satuan: Pcs, Kg, Liter, Dus, Bungkus, Botol, Pack, Sachet.',
              },
              barcode: {
                type: Type.STRING,
                description:
                  'Angka barcode jika terbaca jelas di foto, atau "" jika tidak terlihat.',
              },
            },
            required: ['name', 'category', 'unit', 'barcode'],
          },
        },
      });

    let response;
    try {
      response = await callGemini();
    } catch (firstErr) {
      const firstMsg = firstErr instanceof Error ? firstErr.message : '';
      if (/503|429|UNAVAILABLE|RESOURCE_EXHAUSTED/i.test(firstMsg)) {
        await new Promise((resolve) => setTimeout(resolve, 650));
        response = await callGemini();
      } else {
        throw firstErr;
      }
    }

    const rawJson = (response.text ?? '{}').trim();
    let parsedResult: {
      name?: unknown;
      category?: unknown;
      unit?: unknown;
      barcode?: unknown;
    };

    try {
      parsedResult = JSON.parse(rawJson);
    } catch {
      res.status(502).json({
        error: 'Respon AI tidak berbentuk JSON yang valid. Silakan coba scan ulang.',
      });
      return;
    }

    const cleanName =
      typeof parsedResult.name === 'string' ? parsedResult.name.trim() : '';

    const rawCategory =
      typeof parsedResult.category === 'string' ? parsedResult.category.trim() : '';
    const matchedCategory = mergedCategories.find(
      (c) => c.toLowerCase() === rawCategory.toLowerCase()
    );
    const validCategory = matchedCategory ?? 'Sembako';

    const rawUnit =
      typeof parsedResult.unit === 'string' ? parsedResult.unit.trim() : '';
    const validUnit = ALLOWED_UNITS.includes(
      rawUnit as (typeof ALLOWED_UNITS)[number]
    )
      ? rawUnit
      : 'Pcs';

    const cleanBarcode =
      typeof parsedResult.barcode === 'string'
        ? parsedResult.barcode.replace(/\D/g, '')
        : '';

    res.status(200).json({
      name: cleanName,
      category: validCategory,
      unit: validUnit,
      barcode: cleanBarcode,
    });
  } catch (err) {
    const rawMessage = err instanceof Error ? err.message : '';
    const friendlyMessage = /503|429|UNAVAILABLE|RESOURCE_EXHAUSTED/i.test(rawMessage)
      ? 'Server AI sedang padat sesaat. Silakan ketuk Kamera AI untuk scan ulang atau isi manual.'
      : rawMessage || 'Terjadi kesalahan saat menganalisis foto produk.';
    res.status(500).json({ error: friendlyMessage });
  }
}
