import { useState } from 'react';
import { CheckCircle2, Download, FileText, ImageDown, Printer, Share2, X } from 'lucide-react';
import { Transaction } from '../types/pos';
import { formatDateTime, formatRupiah } from '../utils/format';

interface ReceiptModalProps {
  transaction: Transaction | null;
  onClose: () => void;
  isReprint?: boolean;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildPrintableReceiptHtml(transaction: Transaction, autoPrint = false): string {
  const paymentDetail = `${transaction.paymentMethod}${
    transaction.eWalletProvider ? ` (${transaction.eWalletProvider})` : ''
  }${transaction.cardLast4 ? ` · **** ${transaction.cardLast4}` : ''}`;

  const itemRows = transaction.items
    .map(
      (item) => `
      <div class="item">
        <div class="item-name">${escapeHtml(item.name)}</div>
        <div class="row muted">
          <span>${item.quantity} ${escapeHtml(item.unit)} x ${escapeHtml(formatRupiah(item.sellPrice))}</span>
          <span class="bold">${escapeHtml(formatRupiah(item.subtotal))}</span>
        </div>
      </div>`
    )
    .join('');

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Struk ${escapeHtml(transaction.invoiceNumber)} - TOKO BU NIKMAH</title>
  <style>
    @page { size: 80mm auto; margin: 4mm; }
    * { box-sizing: border-box; }
    body {
      font-family: "Courier New", Courier, monospace;
      width: 72mm;
      margin: 0 auto;
      padding: 4mm 2mm;
      color: #000;
      background: #fff;
      font-size: 12px;
      line-height: 1.4;
    }
    .center { text-align: center; }
    .title { font-size: 15px; font-weight: 800; letter-spacing: 0.5px; }
    .small { font-size: 10.5px; }
    .divider { border-top: 1px dashed #444; margin: 8px 0; }
    .row { display: flex; justify-content: space-between; gap: 8px; }
    .item { margin-bottom: 6px; }
    .item-name { font-weight: 700; }
    .bold { font-weight: 700; }
    .total-row { font-size: 14px; font-weight: 800; margin-top: 4px; }
    .muted { color: #222; }
  </style>
</head>
<body>
  <div class="center">
    <div class="title">TOKO BU NIKMAH</div>
    <div class="small">Toko Kelontong &amp; Kebutuhan Harian</div>
    <div class="small">Jl. Melati Raya No. 18 · Telp 0812-3456-7890</div>
  </div>
  <div class="divider"></div>
  <div class="small">
    <div class="row"><span>No. Struk</span><span class="bold">${escapeHtml(transaction.invoiceNumber)}</span></div>
    <div class="row"><span>Waktu</span><span>${escapeHtml(formatDateTime(transaction.createdAt))}</span></div>
    <div class="row"><span>Kasir</span><span>${escapeHtml(transaction.cashierName)}</span></div>
  </div>
  <div class="divider"></div>
  ${itemRows}
  <div class="divider"></div>
  <div class="small">
    <div class="row"><span>Subtotal</span><span>${escapeHtml(formatRupiah(transaction.subtotal))}</span></div>
    ${
      transaction.discountAmount > 0
        ? `<div class="row"><span>Diskon</span><span>-${escapeHtml(formatRupiah(transaction.discountAmount))}</span></div>`
        : ''
    }
    <div class="row total-row"><span>TOTAL BAYAR</span><span>${escapeHtml(formatRupiah(transaction.total))}</span></div>
  </div>
  <div class="divider"></div>
  <div class="small">
    <div class="row"><span>Pembayaran</span><span class="bold">${escapeHtml(paymentDetail)}</span></div>
    ${
      transaction.paymentMethod === 'Tunai'
        ? `
      <div class="row"><span>Uang Diterima</span><span>${escapeHtml(formatRupiah(transaction.cashReceived))}</span></div>
      <div class="row bold"><span>Kembalian</span><span>${escapeHtml(formatRupiah(transaction.changeAmount))}</span></div>
    `
        : ''
    }
    ${transaction.note ? `<div style="margin-top:4px;">Catatan: ${escapeHtml(transaction.note)}</div>` : ''}
  </div>
  <div class="divider"></div>
  <div class="center small">
    <div class="bold">Terima Kasih Telah Berbelanja</div>
    <div>Senyum Anda Adalah Kebanggaan Kami</div>
  </div>
  ${autoPrint ? '<script>window.onload = function(){ window.print(); };</script>' : ''}
</body>
</html>`;
}

function renderReceiptToPngBlob(transaction: Transaction): Promise<Blob | null> {
  return new Promise((resolve) => {
    const width = 560;
    const lineHeight = 28;
    const itemLinesCount = transaction.items.length * 2;
    const extraLines =
      (transaction.discountAmount > 0 ? 1 : 0) +
      (transaction.paymentMethod === 'Tunai' ? 2 : 0) +
      (transaction.note ? 1 : 0);
    const height = 430 + itemLinesCount * lineHeight + extraLines * lineHeight;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      resolve(null);
      return;
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);

    const padX = 32;
    let y = 44;

    const drawCenter = (text: string, font: string, color = '#0F172A') => {
      ctx.font = font;
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.fillText(text, width / 2, y);
      y += lineHeight;
    };

    const drawRow = (left: string, right: string, font: string, color = '#0F172A') => {
      ctx.font = font;
      ctx.fillStyle = color;
      ctx.textAlign = 'left';
      ctx.fillText(left, padX, y);
      ctx.textAlign = 'right';
      ctx.fillText(right, width - padX, y);
      y += lineHeight;
    };

    const drawDashedLine = () => {
      ctx.save();
      ctx.strokeStyle = '#CBD5E1';
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(padX, y - 8);
      ctx.lineTo(width - padX, y - 8);
      ctx.stroke();
      ctx.restore();
      y += 14;
    };

    drawCenter('TOKO BU NIKMAH', 'bold 24px monospace', '#0F172A');
    drawCenter('Toko Kelontong & Kebutuhan Harian', '15px monospace', '#475569');
    drawCenter('Jl. Melati Raya No. 18 · 0812-3456-7890', '14px monospace', '#64748B');
    y += 6;
    drawDashedLine();

    drawRow('No. Struk', transaction.invoiceNumber, 'bold 16px monospace');
    drawRow('Waktu', formatDateTime(transaction.createdAt), '15px monospace', '#334155');
    drawRow('Kasir', transaction.cashierName, '15px monospace', '#334155');
    y += 4;
    drawDashedLine();

    transaction.items.forEach((item) => {
      ctx.font = 'bold 16px monospace';
      ctx.fillStyle = '#0F172A';
      ctx.textAlign = 'left';
      ctx.fillText(item.name.slice(0, 42), padX, y);
      y += lineHeight - 4;
      drawRow(
        `${item.quantity} ${item.unit} x ${formatRupiah(item.sellPrice)}`,
        formatRupiah(item.subtotal),
        '15px monospace',
        '#334155'
      );
    });

    y += 4;
    drawDashedLine();

    drawRow('Subtotal', formatRupiah(transaction.subtotal), '16px monospace', '#334155');
    if (transaction.discountAmount > 0) {
      drawRow('Diskon', `-${formatRupiah(transaction.discountAmount)}`, '16px monospace', '#B91C1C');
    }
    y += 4;
    drawRow('TOTAL BAYAR', formatRupiah(transaction.total), 'bold 20px monospace', '#065F46');
    y += 4;
    drawDashedLine();

    const methodText = `${transaction.paymentMethod}${
      transaction.eWalletProvider ? ` (${transaction.eWalletProvider})` : ''
    }${transaction.cardLast4 ? ` · **** ${transaction.cardLast4}` : ''}`;
    drawRow('Pembayaran', methodText, 'bold 15px monospace');

    if (transaction.paymentMethod === 'Tunai') {
      drawRow('Uang Diterima', formatRupiah(transaction.cashReceived), '15px monospace', '#334155');
      drawRow('Kembalian', formatRupiah(transaction.changeAmount), 'bold 16px monospace', '#065F46');
    }
    if (transaction.note) {
      ctx.font = '14px monospace';
      ctx.fillStyle = '#475569';
      ctx.textAlign = 'left';
      ctx.fillText(`Catatan: ${transaction.note.slice(0, 44)}`, padX, y);
      y += lineHeight;
    }

    y += 6;
    drawDashedLine();
    drawCenter('Terima Kasih Telah Berbelanja', 'bold 16px monospace', '#0F172A');
    drawCenter('Senyum Anda Adalah Kebanggaan Kami', '14px monospace', '#64748B');

    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

export function ReceiptModal({ transaction, onClose, isReprint = false }: ReceiptModalProps) {
  const [printNotice, setPrintNotice] = useState<string>('');

  if (!transaction) return null;

  const handlePrint = () => {
    setPrintNotice('');
    try {
      const html = buildPrintableReceiptHtml(transaction, false);
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      iframe.setAttribute('aria-hidden', 'true');
      document.body.appendChild(iframe);

      const frameDoc = iframe.contentWindow?.document;
      if (frameDoc && iframe.contentWindow) {
        frameDoc.open();
        frameDoc.write(html);
        frameDoc.close();

        setTimeout(() => {
          try {
            iframe.contentWindow?.focus();
            iframe.contentWindow?.print();
          } catch {
            try {
              window.print();
            } catch {
              // Handled below
            }
          }
          setTimeout(() => {
            if (document.body.contains(iframe)) {
              document.body.removeChild(iframe);
            }
          }, 1500);
        }, 120);
      } else {
        window.print();
      }

      // Show helpful mobile/iframe fallback note if browser blocks iframe print dialog silently
      setPrintNotice(
        'Dialog cetak telah dipicu. Jika printer tidak muncul di browser HP/preview, gunakan tombol "Unduh PNG" atau "HTML Cetak" di bawah.'
      );
    } catch {
      try {
        window.print();
      } catch {
        setPrintNotice(
          'Browser membatasi cetak langsung di dalam iframe. Gunakan tombol "Unduh PNG" atau "HTML Cetak" di bawah.'
        );
      }
    }
  };

  const handleDownloadPng = async () => {
    const blob = await renderReceiptToPngBlob(transaction);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Struk-${transaction.invoiceNumber}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadPrintableHtml = () => {
    const html = buildPrintableReceiptHtml(transaction, true);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Cetak-Struk-${transaction.invoiceNumber}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadTxt = () => {
    const lines = [
      '========================================',
      '            TOKO BU NIKMAH              ',
      '   Toko Kelontong & Kebutuhan Harian    ',
      '      Jl. Melati Raya No. 18, Pasar     ',
      '========================================',
      `No. Transaksi : ${transaction.invoiceNumber}`,
      `Tanggal       : ${formatDateTime(transaction.createdAt)}`,
      `Kasir         : ${transaction.cashierName}`,
      '----------------------------------------',
      ...transaction.items.flatMap((item) => [
        item.name,
        `  ${item.quantity} ${item.unit} x ${formatRupiah(item.sellPrice)} = ${formatRupiah(item.subtotal)}`,
      ]),
      '----------------------------------------',
      `Subtotal      : ${formatRupiah(transaction.subtotal)}`,
      ...(transaction.discountAmount > 0
        ? [`Diskon        : -${formatRupiah(transaction.discountAmount)}`]
        : []),
      `TOTAL BAYAR   : ${formatRupiah(transaction.total)}`,
      `Metode Bayar  : ${transaction.paymentMethod}${
        transaction.eWalletProvider ? ` (${transaction.eWalletProvider})` : ''
      }${transaction.cardLast4 ? ` (**** ${transaction.cardLast4})` : ''}`,
      ...(transaction.paymentMethod === 'Tunai'
        ? [
            `Tunai         : ${formatRupiah(transaction.cashReceived)}`,
            `Kembalian     : ${formatRupiah(transaction.changeAmount)}`,
          ]
        : []),
      ...(transaction.note ? [`Catatan       : ${transaction.note}`] : []),
      '========================================',
      '  Terima kasih atas kunjungan Anda!     ',
      '========================================',
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Struk-${transaction.invoiceNumber}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleShareReceipt = async () => {
    const blob = await renderReceiptToPngBlob(transaction);
    const nav = navigator as Navigator & {
      canShare?: (data?: ShareData) => boolean;
    };

    if (blob && nav.share) {
      const file = new File([blob], `Struk-${transaction.invoiceNumber}.png`, {
        type: 'image/png',
      });
      try {
        if (!nav.canShare || nav.canShare({ files: [file] })) {
          await nav.share({
            title: `Struk ${transaction.invoiceNumber} - TOKO BU NIKMAH`,
            text: `Struk belanja TOKO BU NIKMAH (${formatRupiah(transaction.total)})`,
            files: [file],
          });
          return;
        }
      } catch {
        // User cancelled or file share unsupported, fall back below
      }
    }

    if (nav.share) {
      try {
        await nav.share({
          title: `Struk ${transaction.invoiceNumber}`,
          text: `TOKO BU NIKMAH\nNo: ${transaction.invoiceNumber}\nTotal: ${formatRupiah(transaction.total)}`,
        });
        return;
      } catch {
        // Fallback to PNG download
      }
    }

    await handleDownloadPng();
  };

  return (
    <div
      className="print-modal-root fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-title"
    >
      <div className="print-modal-card bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Top Modal Status Header */}
        <div className="px-5 py-4 bg-emerald-900 text-white flex items-center justify-between shrink-0 no-print">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <h2 id="receipt-title" className="text-sm font-bold">
                {isReprint ? 'Detail & Cetak Ulang Struk' : 'Transaksi Berhasil'}
              </h2>
              <p className="text-xs text-emerald-100 font-mono">{transaction.invoiceNumber}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup struk"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-emerald-100 hover:bg-emerald-800 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Thermal Receipt Body */}
        <div className="print-modal-scroll p-5 sm:p-6 overflow-y-auto bg-slate-50 pos-scroll flex-1">
          <div
            id="printable-receipt"
            className="bg-white border border-slate-200 rounded-xl p-5 font-mono text-xs text-slate-900 space-y-3 shadow-xs"
          >
            <div className="text-center border-b border-dashed border-slate-300 pb-3">
              <div className="text-base font-extrabold tracking-wide text-slate-950">
                TOKO BU NIKMAH
              </div>
              <div className="text-[11px] text-slate-600 mt-0.5">
                Toko Kelontong &amp; Kebutuhan Harian
              </div>
              <div className="text-[11px] text-slate-500">
                Jl. Melati Raya No. 18 · Telp 0812-3456-7890
              </div>
            </div>

            <div className="space-y-1 text-[11px] border-b border-dashed border-slate-300 pb-3">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">No. Struk</span>
                <span className="font-bold text-slate-900 tabular-nums">
                  {transaction.invoiceNumber}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Waktu</span>
                <span className="tabular-nums">{formatDateTime(transaction.createdAt)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Kasir</span>
                <span>{transaction.cashierName}</span>
              </div>
            </div>

            {/* Item Lines */}
            <div className="space-y-2 border-b border-dashed border-slate-300 pb-3">
              {transaction.items.map((item, idx) => (
                <div key={`${item.productId}-${idx}`} className="space-y-0.5">
                  <div className="font-semibold text-slate-900">{item.name}</div>
                  <div className="flex justify-between text-[11px] text-slate-600 tabular-nums">
                    <span>
                      {item.quantity} {item.unit} x {formatRupiah(item.sellPrice)}
                    </span>
                    <span className="font-semibold text-slate-900">
                      {formatRupiah(item.subtotal)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="space-y-1.5 text-[11px] border-b border-dashed border-slate-300 pb-3 tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-600">Subtotal</span>
                <span>{formatRupiah(transaction.subtotal)}</span>
              </div>
              {transaction.discountAmount > 0 && (
                <div className="flex justify-between text-red-700">
                  <span>Diskon</span>
                  <span>-{formatRupiah(transaction.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-extrabold text-slate-950 pt-1">
                <span>TOTAL BAYAR</span>
                <span>{formatRupiah(transaction.total)}</span>
              </div>
            </div>

            {/* Payment Details */}
            <div className="space-y-1 text-[11px] tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-600">Pembayaran</span>
                <span className="font-semibold">
                  {transaction.paymentMethod}
                  {transaction.eWalletProvider ? ` (${transaction.eWalletProvider})` : ''}
                  {transaction.cardLast4 ? ` · **** ${transaction.cardLast4}` : ''}
                </span>
              </div>
              {transaction.paymentMethod === 'Tunai' && (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Uang Diterima</span>
                    <span>{formatRupiah(transaction.cashReceived)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-emerald-800">
                    <span>Kembalian</span>
                    <span>{formatRupiah(transaction.changeAmount)}</span>
                  </div>
                </>
              )}
              {transaction.note && (
                <div className="pt-1.5 text-[11px] text-slate-600">
                  Catatan: {transaction.note}
                </div>
              )}
            </div>

            <div className="text-center pt-3 border-t border-dashed border-slate-300 text-[11px] text-slate-500">
              <p className="font-semibold text-slate-700">Terima Kasih Telah Berbelanja</p>
              <p>Senyum Anda Adalah Kebanggaan Kami</p>
            </div>
          </div>

          {printNotice && (
            <div className="mt-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-950 leading-relaxed no-print">
              {printNotice}
            </div>
          )}
        </div>

        {/* Bottom Actions (Properly sized touch buttons on mobile & desktop) */}
        <div className="p-4 border-t border-slate-200 bg-white space-y-2.5 shrink-0 no-print">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="h-11 px-4 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4 shrink-0" />
              <span>Cetak Struk</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPng}
              className="h-11 px-4 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <ImageDown className="w-4 h-4 shrink-0" />
              <span>Unduh Gambar (PNG)</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={handleDownloadPrintableHtml}
              className="h-10 px-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 shrink-0" />
              <span>HTML Cetak</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadTxt}
              className="h-10 px-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>Teks (.txt)</span>
            </button>

            <button
              type="button"
              onClick={handleShareReceipt}
              className="h-10 px-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" />
              <span>Bagikan</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full h-11 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-sm font-extrabold transition-colors cursor-pointer"
          >
            {isReprint ? 'Tutup' : 'Selesai'}
          </button>
        </div>
      </div>
    </div>
  );
}
