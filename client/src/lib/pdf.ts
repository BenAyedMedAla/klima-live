import { pdfjs } from 'react-pdf';
// Le worker est émis comme asset par Vite (dev et build) : pas de CDN.
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export { pdfjs };
