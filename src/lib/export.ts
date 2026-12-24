import { today } from './dates';
type Cell = string | number;
const save = (blob: Blob, name: string) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
/** Quote cells and neutralise spreadsheet formula injection. */
export const csvCell = (v: Cell) => {
  let s = String(v ?? '');
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
};
export async function exportData(kind: 'csv' | 'xlsx' | 'pdf', name: string, head: string[], rows: Cell[][]) {
  const file = `kivopay-${name}-${today()}.${kind}`;
  if (kind === 'csv') {
    save(new Blob(['\uFEFF' + [head, ...rows].map(r => r.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv' }), file);
  } else if (kind === 'xlsx') {
    const { default: Excel } = await import('exceljs');
    const wb = new Excel.Workbook();
    const ws = wb.addWorksheet(name.slice(0, 31));
    ws.addRow(head).font = { bold: true };
    ws.addRows(rows);
    ws.columns.forEach(c => { c.width = 20; });
    rows[0]?.forEach((v, i) => { if (typeof v === 'number') ws.getColumn(i + 1).numFmt = '#,##0.00'; });
    save(new Blob([await wb.xlsx.writeBuffer()]), file);
  } else {
    const { jsPDF } = await import('jspdf');
    const { default: autoTable } = await import('jspdf-autotable');
    const doc = new jsPDF();
    doc.text(`KIVOPAY - ${name}`, 14, 16);
    // built-in PDF fonts have no peso sign, so amounts are plain numbers in PHP
    autoTable(doc, { startY: 22, head: [head], body: rows.map(r => r.map(v => typeof v === 'number' ? v.toLocaleString('en-PH', { minimumFractionDigits: 2 }) : v)), headStyles: { fillColor: [8, 102, 245] } });
    doc.save(file);
  }
}
