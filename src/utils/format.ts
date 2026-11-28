import { Transaction } from '../types/pos';

export function formatRupiah(amount: number): string {
  const rounded = Math.round(amount);
  return 'Rp ' + rounded.toLocaleString('id-ID');
}

export function formatNumber(value: number): string {
  return value.toLocaleString('id-ID');
}

export function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateOnly(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatTimeOnly(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function toLocalDateKey(isoString: string): string {
  const d = new Date(isoString);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function generateInvoiceNumber(sequenceIndex: number): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const seq = String(sequenceIndex).padStart(4, '0');
  return `TRX-${y}${m}${d}-${seq}`;
}

export function generateBarcode(): string {
  const prefix = '899';
  const rand = Math.floor(1000000000 + Math.random() * 9000000000);
  return `${prefix}${String(rand).slice(0, 10)}`;
}

export function exportTransactionsToCSV(transactions: Transaction[], filenamePrefix = 'laporan-toko-bu-nikmah'): void {
  const headers = [
    'No. Transaksi',
    'Tanggal & Jam',
    'Kasir',
    'Rincian Item',
    'Jumlah Item',
    'Subtotal (Rp)',
    'Diskon (Rp)',
    'Total Bayar (Rp)',
    'Metode Pembayaran',
    'Keterangan Metode',
    'Uang Diterima (Rp)',
    'Kembalian (Rp)',
    'Catatan',
  ];

  const escapeCsv = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = transactions.map((trx) => {
    const itemsSummary = trx.items.map((i) => `${i.name} (${i.quantity} ${i.unit})`).join('; ');
    const totalQty = trx.items.reduce((acc, i) => acc + i.quantity, 0);
    const methodDetail =
      trx.paymentMethod === 'E-Wallet' && trx.eWalletProvider
        ? trx.eWalletProvider
        : trx.paymentMethod === 'Kartu' && trx.cardLast4
          ? `**** ${trx.cardLast4}`
          : '-';

    return [
      trx.invoiceNumber,
      formatDateTime(trx.createdAt),
      trx.cashierName,
      itemsSummary,
      totalQty,
      trx.subtotal,
      trx.discountAmount,
      trx.total,
      trx.paymentMethod,
      methodDetail,
      trx.cashReceived,
      trx.changeAmount,
      trx.note || '-',
    ]
      .map(escapeCsv)
      .join(',');
  });

  const csvContent = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const todayStr = toLocalDateKey(new Date().toISOString());
  link.href = url;
  link.setAttribute('download', `${filenamePrefix}-${todayStr}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
