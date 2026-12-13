declare module 'pdfmake/build/pdfmake' {
  import type { TDocumentDefinitions } from 'pdfmake/interfaces';
  
  interface PdfMake {
    vfs: Record<string, string>;
    createPdf: (docDefinition: TDocumentDefinitions) => {
      getBlob: (callback: (blob: Blob) => void) => void;
      getBuffer: (callback: (buffer: Uint8Array) => void) => void;
      getBase64: (callback: (base64: string) => void) => void;
      download: (filename?: string) => void;
      open: () => void;
      print: () => void;
    };
  }
  
  const pdfMake: PdfMake;
  export = pdfMake;
}

declare module 'pdfmake/build/vfs_fonts' {
  const vfs: { pdfMake: { vfs: Record<string, string> }; vfs: Record<string, string> };
  export = vfs;
}