import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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

function parseDataUrl(dataUrl: string): { mimeType: string; base64Data: string } | null {
  const match = /^data:(image\/(?:jpeg|jpg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/i.exec(
    dataUrl.trim()
  );
  if (!match) return null;
  const mimeType = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
  return { mimeType, base64Data: match[2] };
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '10mb' }));

  app.post('/api/analyze-product', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        res.status(500).json({
          error:
            'Kunci Gemini API belum diatur. Silakan periksa GEMINI_API_KEY pada panel Settings > Secrets.',
        });
        return;
      }

      const imageDataUrl = req.body?.imageDataUrl;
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

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const prompt = [
        'Analisis foto produk toko kelontong Indonesia ini secara teliti.',
        'Kembalikan HANYA data JSON sesuai skema untuk mengisi form katalog produk POS:',
        '1. name: Nama lengkap produk beserta merek, varian/rasa, dan berat/isi bersih secara rapi dalam Bahasa Indonesia (contoh: "Deterjen Bubuk Rinso Anti Noda 770gr", "Minyak Goreng Bimoli 1L", "Indomie Goreng 85gr").',
        `2. category: Pilih tepat SATU kategori yang paling cocok dari daftar: ${ALLOWED_CATEGORIES.join(', ')}.`,
        `3. unit: Pilih tepat SATU satuan kemasan jual yang paling cocok dari daftar: ${ALLOWED_UNITS.join(', ')}.`,
        '4. barcode: Jika deretan angka barcode (EAN-13 / EAN-8 / UPC) terbaca jelas pada kemasan di foto, tulis hanya angkanya tanpa spasi. Jika tidak ada atau buram/tidak terbaca, kembalikan string kosong "".',
      ].join('\n');

      const response = await ai.models.generateContent({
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
                description:
                  'Salah satu kategori dari daftar: Sembako, Minuman, Makanan, Snack, Perawatan Tubuh, Perawatan Rumah, Bumbu Dapur, Frozen Food, Kebutuhan Bayi, ATK, Pulsa & Token.',
              },
              unit: {
                type: Type.STRING,
                description:
                  'Salah satu satuan dari daftar: Pcs, Kg, Liter, Dus, Bungkus, Botol, Pack, Sachet.',
              },
              barcode: {
                type: Type.STRING,
                description:
                  'Angka barcode jika terbaca jelas di foto, atau string kosong "" jika tidak terlihat.',
              },
            },
            required: ['name', 'category', 'unit', 'barcode'],
          },
        },
      });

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
          error: 'Respon AI tidak berbentuk JSON yang valid. Silakan coba foto ulang.',
        });
        return;
      }

      const cleanName =
        typeof parsedResult.name === 'string' ? parsedResult.name.trim() : '';

      const rawCategory =
        typeof parsedResult.category === 'string' ? parsedResult.category.trim() : '';
      const validCategory = ALLOWED_CATEGORIES.includes(
        rawCategory as (typeof ALLOWED_CATEGORIES)[number]
      )
        ? rawCategory
        : 'Sembako';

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

      res.json({
        name: cleanName,
        category: validCategory,
        unit: validUnit,
        barcode: cleanBarcode,
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Terjadi kesalahan saat menganalisis foto produk.';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${port}`);
  });
}

startServer();
