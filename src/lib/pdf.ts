import { File } from 'expo-file-system';
import * as Print from 'expo-print';

async function toBase64DataUri(uri: string): Promise<string> {
  const file = new File(uri);
  const base64 = await file.base64();
  const extension = uri.split('.').pop()?.toLowerCase();
  const mime = extension === 'png' ? 'image/png' : 'image/jpeg';
  return `data:${mime};base64,${base64}`;
}

function buildHtml(dataUris: string[]): string {
  const pages = dataUris
    .map(
      (dataUri) => `
        <div class="page">
          <img src="${dataUri}" />
        </div>`,
    )
    .join('');

  return `
    <html>
      <head>
        <style>
          @page { margin: 0; }
          body { margin: 0; }
          .page {
            width: 100vw;
            height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            page-break-after: always;
          }
          .page img {
            max-width: 100%;
            max-height: 100%;
            object-fit: contain;
          }
        </style>
      </head>
      <body>${pages}</body>
    </html>`;
}

export async function generatePdf(uris: string[]): Promise<string> {
  if (uris.length === 0) {
    throw new Error('No photos to export');
  }

  const dataUris = await Promise.all(uris.map(toBase64DataUri));
  const html = buildHtml(dataUris);
  const { uri } = await Print.printToFileAsync({ html, base64: false });
  return uri;
}
