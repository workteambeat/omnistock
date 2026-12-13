import { PassThrough } from 'stream';
import ExcelJS from 'exceljs';
import type { Product } from '@/types/catalog';
import type { StockBalance } from '@/types/movements';
import type { Movement } from '@/types/movements';
import type { Alert } from '@/types/alerts';

export interface StockReportData {
  orgName: string;
  currency: string;
  generatedAt: string;
  items: Array<{
    product: Product;
    warehouse: string;
    location: string;
    lot: string | null;
    quantity: string;
    reserved: string;
    available: string;
    avgCost: string;
    totalValue: string;
  }>;
  totals: {
    totalItems: number;
    totalValue: number;
  };
}

export interface KardexReportData {
  orgName: string;
  productName: string;
  productSku: string;
  currency: string;
  generatedAt: string;
  movements: Array<{
    date: string;
    type: string;
    warehouse: string;
    location: string;
    lot: string | null;
    qtyIn: string;
    qtyOut: string;
    balance: string;
    unitCost: string;
    reference: string;
  }>;
  summary: {
    totalIn: number;
    totalOut: number;
    finalBalance: number;
  };
}

export interface DashboardReportData {
  orgName: string;
  currency: string;
  generatedAt: string;
  metrics: {
    totalValue: number;
    skuCount: number;
    openAlerts: number;
    movementsCount: number;
  };
  trend: Array<{ label: string; value: number }>;
  recentMovements: Array<{
    date: string;
    type: string;
    product: string;
    quantity: number;
  }>;
  topProducts: Array<{ name: string; value: number; movement: number }>;
}

export interface AlertsReportData {
  orgName: string;
  generatedAt: string;
  alerts: Array<{
    id: string;
    type: string;
    product: string;
    warehouse: string;
    lot: string | null;
    message: string;
    acknowledged: boolean;
    createdAt: string;
  }>;
}

function formatCurrency(value: number, currency: string): string {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('es-ES');
}

function formatDateTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleString('es-ES');
}

function addHeaderRows(worksheet: ExcelJS.Worksheet, title: string, orgName: string, generatedAt: string, currency?: string) {
  worksheet.mergeCells('A1:K1');
  worksheet.getCell('A1').value = title;
  worksheet.getCell('A1').font = { bold: true, size: 16, color: { argb: 'FF1F2937' } };
  worksheet.getCell('A1').alignment = { horizontal: 'left' };

  worksheet.mergeCells('A2:K2');
  const subtitle = currency ? `${orgName} · ${formatDateTime(generatedAt)} · Moneda: ${currency}` : `${orgName} · ${formatDateTime(generatedAt)}`;
  worksheet.getCell('A2').value = subtitle;
  worksheet.getCell('A2').font = { size: 10, color: { argb: 'FF6B7280' } };
  worksheet.getCell('A2').alignment = { horizontal: 'left' };

  worksheet.getRow(3).height = 10;
}

function styleHeaderRow(worksheet: ExcelJS.Worksheet, rowNumber: number, columnCount: number) {
  const row = worksheet.getRow(rowNumber);
  row.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 9 };
  row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF374151' } };
  row.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  row.height = 25;
  
  for (let i = 1; i <= columnCount; i++) {
    const cell = row.getCell(i);
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFE5E7EB' } },
      bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
      left: { style: 'thin', color: { argb: 'FFE5E7EB' } },
      right: { style: 'thin', color: { argb: 'FFE5E7EB' } },
    };
  }
}

function styleDataRow(worksheet: ExcelJS.Worksheet, rowNumber: number, columnCount: number) {
  const row = worksheet.getRow(rowNumber);
  row.font = { size: 9 };
  row.height = 22;
  
  for (let i = 1; i <= columnCount; i++) {
    const cell = row.getCell(i);
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFE5E7EB' } },
      bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
      left: { style: 'thin', color: { argb: 'FFE5E7EB' } },
      right: { style: 'thin', color: { argb: 'FFE5E7EB' } },
    };
    cell.alignment = { vertical: 'middle', wrapText: true };
  }
}

function styleTotalsRow(worksheet: ExcelJS.Worksheet, rowNumber: number, columnCount: number) {
  const row = worksheet.getRow(rowNumber);
  row.font = { bold: true, size: 9, color: { argb: 'FF1F2937' } };
  row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F4F6' } };
  row.height = 25;
  
  for (let i = 1; i <= columnCount; i++) {
    const cell = row.getCell(i);
    cell.border = {
      top: { style: 'medium', color: { argb: 'FF374151' } },
      bottom: { style: 'medium', color: { argb: 'FF374151' } },
      left: { style: 'thin', color: { argb: 'FFE5E7EB' } },
      right: { style: 'thin', color: { argb: 'FFE5E7EB' } },
    };
  }
}

async function createWorkbook(): Promise<{ workbook: ExcelJS.stream.xlsx.WorkbookWriter; buffer: Promise<Buffer> }> {
  const stream = new PassThrough();
  const chunks: Buffer[] = [];
  const bufferPromise = new Promise<Buffer>((resolve) => {
    stream.on('data', (chunk) => chunks.push(chunk));
    stream.on('end', () => resolve(Buffer.concat(chunks)));
  });
  const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({ stream });
  return { workbook, buffer: bufferPromise };
}

export async function generateStockReportXlsx(data: StockReportData): Promise<Buffer> {
  const { workbook, buffer } = await createWorkbook();
  const worksheet = workbook.addWorksheet('Existencias');

  worksheet.columns = [
    { header: '#', key: 'index', width: 5 },
    { header: 'SKU', key: 'sku', width: 18 },
    { header: 'Producto', key: 'name', width: 35 },
    { header: 'Almacén', key: 'warehouse', width: 20 },
    { header: 'Ubicación', key: 'location', width: 20 },
    { header: 'Lote', key: 'lot', width: 15 },
    { header: 'Cantidad', key: 'quantity', width: 12 },
    { header: 'Reservado', key: 'reserved', width: 12 },
    { header: 'Disponible', key: 'available', width: 12 },
    { header: 'Costo Prom.', key: 'avgCost', width: 14 },
    { header: 'Valor Total', key: 'totalValue', width: 16 },
  ];

  addHeaderRows(worksheet, 'Reporte de Existencias', data.orgName, data.generatedAt, data.currency);
  
  let rowIndex = 4;
  for (const [index, item] of data.items.entries()) {
    worksheet.addRow({
      index: index + 1,
      sku: item.product.sku,
      name: item.product.name,
      warehouse: item.warehouse,
      location: item.location,
      lot: item.lot || '-',
      quantity: Number(item.quantity),
      reserved: Number(item.reserved),
      available: Number(item.available),
      avgCost: Number(item.avgCost),
      totalValue: Number(item.totalValue),
    });
    rowIndex++;
  }

  const totalsRow = worksheet.addRow({
    index: '',
    sku: '',
    name: `TOTAL: ${data.totals.totalItems} ítems`,
    warehouse: '',
    location: '',
    lot: '',
    quantity: '',
    reserved: '',
    available: '',
    avgCost: '',
    totalValue: data.totals.totalValue,
  });

  const headerRowNum = 4;
  styleHeaderRow(worksheet, headerRowNum, 11);
  
  for (let i = 5; i < rowIndex; i++) {
    styleDataRow(worksheet, i, 11);
  }
  styleTotalsRow(worksheet, rowIndex, 11);

  worksheet.getColumn('avgCost').numFmt = `#,##0.00 ${data.currency}`;
  worksheet.getColumn('totalValue').numFmt = `#,##0.00 ${data.currency}`;
  worksheet.getColumn('quantity').numFmt = '#,##0.0000';
  worksheet.getColumn('reserved').numFmt = '#,##0.0000';
  worksheet.getColumn('available').numFmt = '#,##0.0000';

  worksheet.addRow({ index: '', sku: '', name: '', warehouse: '', location: '', lot: '', quantity: '', reserved: '', available: '', avgCost: '', totalValue: '' });
  const footerRow = worksheet.addRow({ index: `Generado por OmniStock el ${formatDateTime(new Date())}`, sku: '', name: '', warehouse: '', location: '', lot: '', quantity: '', reserved: '', available: '', avgCost: '', totalValue: '' });
  footerRow.font = { size: 8, color: { argb: 'FF9CA3AF' } };
  worksheet.mergeCells(`A${footerRow.number}:K${footerRow.number}`);

  await workbook.commit();
  return buffer;
}

export async function generateKardexReportXlsx(data: KardexReportData): Promise<Buffer> {
  const { workbook, buffer } = await createWorkbook();
  const worksheet = workbook.addWorksheet('Kardex');

  worksheet.columns = [
    { header: '#', key: 'index', width: 5 },
    { header: 'Fecha', key: 'date', width: 18 },
    { header: 'Tipo', key: 'type', width: 20 },
    { header: 'Almacén', key: 'warehouse', width: 20 },
    { header: 'Ubicación', key: 'location', width: 20 },
    { header: 'Lote', key: 'lot', width: 15 },
    { header: 'Entrada', key: 'qtyIn', width: 12 },
    { header: 'Salida', key: 'qtyOut', width: 12 },
    { header: 'Saldo', key: 'balance', width: 12 },
    { header: 'Costo Unit.', key: 'unitCost', width: 14 },
    { header: 'Referencia', key: 'reference', width: 30 },
  ];

  addHeaderRows(worksheet, 'Kardex - Historial de Movimientos', data.orgName, data.generatedAt, data.currency);

  let rowIndex = 4;
  for (const [index, mov] of data.movements.entries()) {
    worksheet.addRow({
      index: index + 1,
      date: mov.date,
      type: mov.type,
      warehouse: mov.warehouse,
      location: mov.location,
      lot: mov.lot || '-',
      qtyIn: mov.qtyIn !== '0' ? Number(mov.qtyIn) : 0,
      qtyOut: mov.qtyOut !== '0' ? Number(mov.qtyOut) : 0,
      balance: Number(mov.balance),
      unitCost: Number(mov.unitCost),
      reference: mov.reference,
    });
    rowIndex++;
  }

  const summaryRow = worksheet.addRow({
    index: '',
    date: '',
    type: `TOTALES: Entradas=${data.summary.totalIn} Salidas=${data.summary.totalOut} Saldo Final=${data.summary.finalBalance}`,
    warehouse: '',
    location: '',
    lot: '',
    qtyIn: data.summary.totalIn,
    qtyOut: data.summary.totalOut,
    balance: data.summary.finalBalance,
    unitCost: '',
    reference: '',
  });

  const headerRowNum = 4;
  styleHeaderRow(worksheet, headerRowNum, 11);
  
  for (let i = 5; i < rowIndex; i++) {
    styleDataRow(worksheet, i, 11);
  }
  styleTotalsRow(worksheet, rowIndex, 11);

  worksheet.getColumn('unitCost').numFmt = `#,##0.00 ${data.currency}`;
  worksheet.getColumn('qtyIn').numFmt = '#,##0.0000';
  worksheet.getColumn('qtyOut').numFmt = '#,##0.0000';
  worksheet.getColumn('balance').numFmt = '#,##0.0000';

  worksheet.addRow({ index: '', date: '', type: '', warehouse: '', location: '', lot: '', qtyIn: '', qtyOut: '', balance: '', unitCost: '', reference: '' });
  const footerRow = worksheet.addRow({ index: `Generado por OmniStock el ${formatDateTime(new Date())}`, date: '', type: '', warehouse: '', location: '', lot: '', qtyIn: '', qtyOut: '', balance: '', unitCost: '', reference: '' });
  footerRow.font = { size: 8, color: { argb: 'FF9CA3AF' } };
  worksheet.mergeCells(`A${footerRow.number}:K${footerRow.number}`);

  await workbook.commit();
  return buffer;
}

export async function generateDashboardReportXlsx(data: DashboardReportData): Promise<Buffer> {
  const { workbook, buffer } = await createWorkbook();
  
  const summarySheet = workbook.addWorksheet('Resumen Ejecutivo');
  summarySheet.columns = [
    { header: 'Métrica', key: 'metric', width: 25 },
    { header: 'Valor', key: 'value', width: 30 },
  ];

  summarySheet.addRow({ metric: 'Dashboard Ejecutivo', value: '' });
  summarySheet.addRow({ metric: `${data.orgName} · ${formatDateTime(data.generatedAt)}`, value: '' });
  summarySheet.addRow({ metric: '', value: '' });
  
  const metrics = [
    { metric: 'Valor Total Inventario', value: formatCurrency(data.metrics.totalValue, data.currency) },
    { metric: 'SKUs Activos', value: data.metrics.skuCount },
    { metric: 'Alertas Abiertas', value: data.metrics.openAlerts },
    { metric: 'Movimientos (7 días)', value: data.metrics.movementsCount },
  ];
  
  for (const m of metrics) {
    summarySheet.addRow(m);
  }
  
  const trendSheet = workbook.addWorksheet('Tendencia 7 Días');
  trendSheet.columns = [
    { header: 'Día', key: 'label', width: 15 },
    { header: 'Unidades', key: 'value', width: 15 },
  ];
  
  trendSheet.addRow({ label: 'Tendencia de Movimientos', value: '' });
  trendSheet.addRow({ label: `${data.orgName} · ${formatDateTime(data.generatedAt)}`, value: '' });
  trendSheet.addRow({ label: '', value: '' });
  
  for (const t of data.trend) {
    trendSheet.addRow({ label: t.label, value: t.value });
  }
  
  const movementsSheet = workbook.addWorksheet('Movimientos Recientes');
  movementsSheet.columns = [
    { header: 'Fecha', key: 'date', width: 20 },
    { header: 'Tipo', key: 'type', width: 20 },
    { header: 'Producto', key: 'product', width: 30 },
    { header: 'Cantidad', key: 'quantity', width: 12 },
  ];
  
  movementsSheet.addRow({ date: 'Movimientos Recientes', type: '', product: '', quantity: '' });
  movementsSheet.addRow({ date: `${data.orgName} · ${formatDateTime(data.generatedAt)}`, type: '', product: '', quantity: '' });
  movementsSheet.addRow({ date: '', type: '', product: '', quantity: '' });
  
  for (const m of data.recentMovements) {
    movementsSheet.addRow({
      date: formatDateTime(m.date),
      type: m.type,
      product: m.product,
      quantity: m.quantity,
    });
  }
  
  if (data.topProducts.length > 0) {
    const topSheet = workbook.addWorksheet('Top Productos');
    topSheet.columns = [
      { header: 'Producto', key: 'name', width: 30 },
      { header: 'Valor', key: 'value', width: 18 },
      { header: 'Movimientos', key: 'movement', width: 15 },
    ];
    
    topSheet.addRow({ name: 'Top Productos por Valor', value: '', movement: '' });
    topSheet.addRow({ name: `${data.orgName} · ${formatDateTime(data.generatedAt)}`, value: '', movement: '' });
    topSheet.addRow({ name: '', value: '', movement: '' });
    
    for (const p of data.topProducts) {
      topSheet.addRow({
        name: p.name,
        value: formatCurrency(p.value, data.currency),
        movement: p.movement,
      });
    }
  }
  
  for (const sheet of workbook.worksheets) {
    // Add empty row based on sheet columns
    const cols = sheet.columns.map(c => c.key).filter((k): k is string => k !== undefined);
    if (cols.length === 0) continue;
    const emptyRow: Record<string, string> = {};
    cols.forEach(k => { emptyRow[k] = ''; });
    sheet.addRow(emptyRow);
    const footerRow = sheet.addRow({ [cols[0]]: `Generado por OmniStock el ${formatDateTime(new Date())}` });
    footerRow.font = { size: 8, color: { argb: 'FF9CA3AF' } };
    sheet.mergeCells(`A${footerRow.number}:${String.fromCharCode(65 + cols.length - 1)}${footerRow.number}`);
  }

  await workbook.commit();
  return buffer;
}

export async function generateAlertsReportXlsx(data: AlertsReportData): Promise<Buffer> {
  const { workbook, buffer } = await createWorkbook();
  const worksheet = workbook.addWorksheet('Alertas');

  worksheet.columns = [
    { header: 'ID', key: 'id', width: 40 },
    { header: 'Tipo', key: 'type', width: 20 },
    { header: 'Producto', key: 'product', width: 30 },
    { header: 'Almacén', key: 'warehouse', width: 20 },
    { header: 'Lote', key: 'lot', width: 15 },
    { header: 'Mensaje', key: 'message', width: 50 },
    { header: 'Reconocida', key: 'acknowledged', width: 12 },
    { header: 'Fecha Creación', key: 'createdAt', width: 20 },
  ];

  addHeaderRows(worksheet, 'Reporte de Alertas', data.orgName, data.generatedAt);

  let rowIndex = 4;
  for (const alert of data.alerts) {
    worksheet.addRow({
      id: alert.id,
      type: alert.type,
      product: alert.product,
      warehouse: alert.warehouse,
      lot: alert.lot || '-',
      message: alert.message,
      acknowledged: alert.acknowledged ? 'Sí' : 'No',
      createdAt: formatDateTime(alert.createdAt),
    });
    rowIndex++;
  }

  const headerRowNum = 4;
  styleHeaderRow(worksheet, headerRowNum, 8);
  
  for (let i = 5; i < rowIndex; i++) {
    styleDataRow(worksheet, i, 8);
  }

  worksheet.addRow({ id: '', type: '', product: '', warehouse: '', lot: '', message: '', acknowledged: '', createdAt: '' });
  const footerRow = worksheet.addRow({ id: `Generado por OmniStock el ${formatDateTime(new Date())}`, type: '', product: '', warehouse: '', lot: '', message: '', acknowledged: '', createdAt: '' });
  footerRow.font = { size: 8, color: { argb: 'FF9CA3AF' } };
  worksheet.mergeCells(`A${footerRow.number}:H${footerRow.number}`);

  await workbook.commit();
  return buffer;
}