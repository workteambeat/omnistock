import pdfMake from 'pdfmake/build/pdfmake';
import pdfFonts from 'pdfmake/build/vfs_fonts';

pdfMake.vfs = pdfFonts.pdfMake?.vfs || pdfFonts.vfs;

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

function formatDate(date: string): string {
  const d = new Date(date);
  return d.toLocaleString('es-ES', { 
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit' 
  });
}

function getTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    out_of_stock: 'Sin stock',
    low_stock: 'Stock bajo',
    replenishment: 'Reposición',
    expiring: 'Próximo a vencer',
    expired: 'Vencido',
  };
  return labels[type] || type;
}

function getTypeColor(type: string): string {
  const colorMap: Record<string, string> = {
    out_of_stock: '#dc2626',
    low_stock: '#f59e0b',
    replenishment: '#3b82f6',
    expiring: '#f97316',
    expired: '#991b1b',
  };
  return colorMap[type] || '#6b7280';
}

export function generateAlertsReportPdf(data: AlertsReportData): Promise<Blob> {
  const rows = data.alerts.map((alert, index) => [
    { text: String(index + 1), style: 'cell', alignment: 'center' },
    { 
      text: getTypeLabel(alert.type), 
      style: 'cell',
      color: getTypeColor(alert.type),
      bold: true,
    },
    { text: alert.product, style: 'cell' },
    { text: alert.warehouse, style: 'cell' },
    { text: alert.lot || '-', style: 'cell' },
    { text: alert.message, style: 'cell' },
    { 
      text: alert.acknowledged ? 'Sí' : 'No', 
      style: 'cell', 
      alignment: 'center',
      color: alert.acknowledged ? '#16a34a' : '#dc2626',
    },
    { text: formatDate(alert.createdAt), style: 'cell' },
  ]);

  const acknowledgedCount = data.alerts.filter(a => a.acknowledged).length;
  const pendingCount = data.alerts.length - acknowledgedCount;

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
      summaryRow: { bold: true, fillColor: '#f3f4f6' },
      footer: { fontSize: 7, color: '#9ca3af', alignment: 'center', marginTop: 20 },
      badge: { fontSize: 7, bold: true, color: 'white', alignment: 'center' },
    },
    content: [
      { text: 'Reporte de Alertas', style: 'header' },
      { 
        columns: [
          { text: `${data.orgName} · ${new Date().toLocaleString('es-ES')}`, style: 'subheader' },
          { 
            stack: [
              { text: `Total: ${data.alerts.length}  |  Pendientes: ${pendingCount}  |  Reconocidas: ${acknowledgedCount}`, style: { fontSize: 9, color: '#374151' } },
            ],
            alignment: 'right',
            width: '*',
          },
        ],
        columnGap: 20,
        marginBottom: 15,
      },
      {
        table: {
          headerRows: 1,
          widths: ['auto', 'auto', '*', 'auto', 'auto', '*', 'auto', 'auto'],
          body: [
            [
              { text: '#', style: 'tableHeader' },
              { text: 'Tipo', style: 'tableHeader' },
              { text: 'Producto', style: 'tableHeader' },
              { text: 'Almacén', style: 'tableHeader' },
              { text: 'Lote', style: 'tableHeader' },
              { text: 'Mensaje', style: 'tableHeader' },
              { text: 'Reconocida', style: 'tableHeader' },
              { text: 'Fecha', style: 'tableHeader' },
            ],
            ...rows,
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
      { text: `Generado por OmniStock el ${new Date().toLocaleString('es-ES')} · Página 1 de 1`, style: 'footer' },
    ],
  };

  const pdfDoc = pdfMake.createPdf(docDefinition);
  return new Promise<Blob>((resolve) => {
    pdfDoc.getBlob((blob: Blob) => resolve(blob));
  });
}