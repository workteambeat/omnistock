import pdfMake from 'pdfmake/build/pdfmake';
import pdfFonts from 'pdfmake/build/vfs_fonts';

pdfMake.vfs = pdfFonts.pdfMake?.vfs || pdfFonts.vfs;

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

export function generateStockReportPdf(data: StockReportData): Promise<Blob> {
  const rows = data.items.map((item, index) => [
    { text: String(index + 1), style: 'cell', alignment: 'center' },
    { text: item.product.sku, style: 'cell' },
    { text: item.product.name, style: 'cell' },
    { text: item.warehouse, style: 'cell' },
    { text: item.location, style: 'cell' },
    { text: item.lot || '-', style: 'cell' },
    { text: item.quantity, style: 'cell', alignment: 'right' },
    { text: item.reserved, style: 'cell', alignment: 'right' },
    { text: item.available, style: 'cell', alignment: 'right', bold: true },
    { text: formatCurrency(Number(item.avgCost), data.currency), style: 'cell', alignment: 'right' },
    { text: formatCurrency(Number(item.totalValue), data.currency), style: 'cell', alignment: 'right', bold: true },
  ]);

  const docDefinition = {
    pageOrientation: 'landscape' as const,
    pageSize: 'A4',
    pageMargins: [20, 20, 20, 20],
    defaultStyle: {
      font: 'Roboto',
      fontSize: 8,
    },
    styles: {
      header: { fontSize: 18, bold: true, color: '#1f2937', marginBottom: 5 },
      subheader: { fontSize: 10, color: '#6b7280', marginBottom: 15 },
      tableHeader: { bold: true, fillColor: '#374151', color: 'white', alignment: 'center' },
      cell: { margin: [2, 2, 2, 2] },
      totalsRow: { bold: true, fillColor: '#f3f4f6' },
      footer: { fontSize: 7, color: '#9ca3af', alignment: 'center', marginTop: 20 },
    },
    content: [
      { text: 'Reporte de Existencias', style: 'header' },
      { text: `${data.orgName} · ${formatDateTime(data.generatedAt)}`, style: 'subheader' },
      {
        table: {
          headerRows: 1,
          widths: ['auto', 'auto', '*', 'auto', 'auto', 'auto', 'auto', 'auto', 'auto', 'auto', 'auto'],
          body: [
            [
              { text: '#', style: 'tableHeader' },
              { text: 'SKU', style: 'tableHeader' },
              { text: 'Producto', style: 'tableHeader' },
              { text: 'Almacén', style: 'tableHeader' },
              { text: 'Ubicación', style: 'tableHeader' },
              { text: 'Lote', style: 'tableHeader' },
              { text: 'Cantidad', style: 'tableHeader' },
              { text: 'Reservado', style: 'tableHeader' },
              { text: 'Disponible', style: 'tableHeader' },
              { text: 'Costo Prom.', style: 'tableHeader' },
              { text: 'Valor Total', style: 'tableHeader' },
            ],
            ...rows,
            [
              { text: '', style: 'totalsRow', colSpan: 10 },
              {},
              {},
              {},
              {},
              {},
              {},
              {},
              {},
              { text: `Total: ${formatCurrency(data.totals.totalValue, data.currency)}`, style: 'totalsRow', alignment: 'right' },
              { text: `${data.totals.totalItems} ítems`, style: 'totalsRow', alignment: 'right' },
            ],
          ],
        },
        layout: {
          hLineWidth: (i: number) => (i === 1 ? 2 : i === rows.length + 1 ? 1 : 0.5),
          vLineWidth: () => 0.5,
          hLineColor: () => '#e5e7eb',
          vLineColor: () => '#e5e7eb',
          paddingTop: () => 3,
          paddingBottom: () => 3,
        },
      },
      { text: `Generado por OmniStock el ${formatDateTime(new Date())} · Página 1 de 1`, style: 'footer' },
    ],
  };

  const pdfDoc = pdfMake.createPdf(docDefinition);
  return new Promise<Blob>((resolve) => {
    pdfDoc.getBlob((blob: Blob) => resolve(blob));
  });
}

export function generateKardexReportPdf(data: KardexReportData): Promise<Blob> {
  const rows = data.movements.map((mov, index) => [
    { text: String(index + 1), style: 'cell', alignment: 'center' },
    { text: formatDate(mov.date), style: 'cell' },
    { text: mov.type, style: 'cell' },
    { text: mov.warehouse, style: 'cell' },
    { text: mov.location, style: 'cell' },
    { text: mov.lot || '-', style: 'cell' },
    { text: mov.qtyIn, style: 'cell', alignment: 'right', color: mov.qtyIn !== '0' ? '#16a34a' : undefined },
    { text: mov.qtyOut, style: 'cell', alignment: 'right', color: mov.qtyOut !== '0' ? '#dc2626' : undefined },
    { text: mov.balance, style: 'cell', alignment: 'right', bold: true },
    { text: formatCurrency(Number(mov.unitCost), data.currency), style: 'cell', alignment: 'right' },
    { text: mov.reference, style: 'cell' },
  ]);

  const docDefinition = {
    pageOrientation: 'landscape' as const,
    pageSize: 'A4',
    pageMargins: [20, 20, 20, 20],
    defaultStyle: { font: 'Roboto', fontSize: 8 },
    styles: {
      header: { fontSize: 18, bold: true, color: '#1f2937', marginBottom: 5 },
      subheader: { fontSize: 10, color: '#6b7280', marginBottom: 15 },
      tableHeader: { bold: true, fillColor: '#374151', color: 'white', alignment: 'center' },
      cell: { margin: [2, 2, 2, 2] },
      summaryRow: { bold: true, fillColor: '#f3f4f6' },
      footer: { fontSize: 7, color: '#9ca3af', alignment: 'center', marginTop: 20 },
    },
    content: [
      { text: 'Kardex - Historial de Movimientos', style: 'header' },
      { text: `${data.orgName} · ${data.productSku} - ${data.productName} · ${formatDateTime(data.generatedAt)}`, style: 'subheader' },
      {
        table: {
          headerRows: 1,
          widths: ['auto', 'auto', 'auto', 'auto', 'auto', 'auto', 'auto', 'auto', 'auto', 'auto', '*'],
          body: [
            [
              { text: '#', style: 'tableHeader' },
              { text: 'Fecha', style: 'tableHeader' },
              { text: 'Tipo', style: 'tableHeader' },
              { text: 'Almacén', style: 'tableHeader' },
              { text: 'Ubicación', style: 'tableHeader' },
              { text: 'Lote', style: 'tableHeader' },
              { text: 'Entrada', style: 'tableHeader' },
              { text: 'Salida', style: 'tableHeader' },
              { text: 'Saldo', style: 'tableHeader' },
              { text: 'Costo', style: 'tableHeader' },
              { text: 'Referencia', style: 'tableHeader' },
            ],
            ...rows,
            [
              { text: '', style: 'summaryRow', colSpan: 10 },
              {},
              {},
              {},
              {},
              {},
              {},
              {},
              {},
              { text: `Total Entradas: ${data.summary.totalIn} | Total Salidas: ${data.summary.totalOut} | Saldo Final: ${data.summary.finalBalance}`, style: 'summaryRow', alignment: 'right' },
            ],
          ],
        },
        layout: {
          hLineWidth: (i: number) => (i === 1 ? 2 : i === rows.length + 1 ? 1 : 0.5),
          vLineWidth: () => 0.5,
          hLineColor: () => '#e5e7eb',
          vLineColor: () => '#e5e7eb',
          paddingTop: () => 3,
          paddingBottom: () => 3,
        },
      },
      { text: `Generado por OmniStock el ${formatDateTime(new Date())}`, style: 'footer' },
    ],
  };

  const pdfDoc = pdfMake.createPdf(docDefinition);
  return new Promise<Blob>((resolve) => {
    pdfDoc.getBlob((blob: Blob) => resolve(blob));
  });
}

export function generateDashboardReportPdf(data: DashboardReportData): Promise<Blob> {
  const docDefinition = {
    pageOrientation: 'portrait' as const,
    pageSize: 'A4',
    pageMargins: [30, 30, 30, 30],
    defaultStyle: { font: 'Roboto', fontSize: 10 },
    styles: {
      header: { fontSize: 22, bold: true, color: '#1f2937', marginBottom: 5 },
      subheader: { fontSize: 11, color: '#6b7280', marginBottom: 20 },
      sectionHeader: { fontSize: 14, bold: true, color: '#374151', margin: [0, 15, 0, 8] },
      metricLabel: { fontSize: 9, color: '#6b7280' },
      metricValue: { fontSize: 16, bold: true, color: '#1f2937' },
      tableHeader: { bold: true, fillColor: '#374151', color: 'white', alignment: 'center' },
      cell: { margin: [3, 3, 3, 3] },
      footer: { fontSize: 8, color: '#9ca3af', alignment: 'center', marginTop: 30 },
    },
    content: [
      { text: 'Dashboard Ejecutivo', style: 'header' },
      { text: `${data.orgName} · ${formatDateTime(data.generatedAt)}`, style: 'subheader' },
      {
        columns: [
          { width: '25%', stack: [
            { text: 'Valor Inventario', style: 'metricLabel' },
            { text: formatCurrency(data.metrics.totalValue, data.currency), style: 'metricValue' },
          ]},
          { width: '25%', stack: [
            { text: 'SKUs Activos', style: 'metricLabel' },
            { text: String(data.metrics.skuCount), style: 'metricValue' },
          ]},
          { width: '25%', stack: [
            { text: 'Alertas Abiertas', style: 'metricLabel' },
            { text: String(data.metrics.openAlerts), style: 'metricValue', color: data.metrics.openAlerts > 0 ? '#dc2626' : '#16a34a' },
          ]},
          { width: '25%', stack: [
            { text: 'Movimientos (7d)', style: 'metricLabel' },
            { text: String(data.metrics.movementsCount), style: 'metricValue' },
          ]},
        ],
        columnGap: 20,
        marginBottom: 20,
      },
      { text: 'Tendencia de Movimientos (7 días)', style: 'sectionHeader' },
      {
        table: {
          headerRows: 1,
          widths: ['*', 'auto'],
          body: [
            [{ text: 'Día', style: 'tableHeader' }, { text: 'Unidades', style: 'tableHeader' }],
            ...data.trend.map(t => [
              { text: t.label, style: 'cell' },
              { text: String(t.value), style: 'cell', alignment: 'right' },
            ]),
          ],
        },
        layout: 'lightHorizontalLines',
        marginBottom: 15,
      },
      { text: 'Movimientos Recientes', style: 'sectionHeader' },
      {
        table: {
          headerRows: 1,
          widths: ['auto', 'auto', '*', 'auto'],
          body: [
            [
              { text: 'Fecha', style: 'tableHeader' },
              { text: 'Tipo', style: 'tableHeader' },
              { text: 'Producto', style: 'tableHeader' },
              { text: 'Cantidad', style: 'tableHeader' },
            ],
            ...data.recentMovements.map(m => [
              { text: formatDateTime(m.date), style: 'cell' },
              { text: m.type, style: 'cell' },
              { text: m.product, style: 'cell' },
              { text: String(m.quantity), style: 'cell', alignment: 'right' },
            ]),
          ],
        },
        layout: 'lightHorizontalLines',
        marginBottom: 15,
      },
      ...(data.topProducts.length > 0 ? [
        { text: 'Top Productos por Valor', style: 'sectionHeader' },
        {
          table: {
            headerRows: 1,
            widths: ['*', 'auto', 'auto'],
            body: [
              [{ text: 'Producto', style: 'tableHeader' }, { text: 'Valor', style: 'tableHeader' }, { text: 'Movimientos', style: 'tableHeader' }],
              ...data.topProducts.map(p => [
                { text: p.name, style: 'cell' },
                { text: formatCurrency(p.value, data.currency), style: 'cell', alignment: 'right' },
                { text: String(p.movement), style: 'cell', alignment: 'right' },
              ]),
            ],
          },
          layout: 'lightHorizontalLines',
        },
      ] : []),
      { text: `Generado por OmniStock el ${formatDateTime(new Date())}`, style: 'footer' },
    ],
  };

  const pdfDoc = pdfMake.createPdf(docDefinition);
  return new Promise<Blob>((resolve) => {
    pdfDoc.getBlob((blob: Blob) => resolve(blob));
  });
}