import { pdfjs } from 'react-pdf';
// Le worker est émis comme asset par Vite (dev et build) : pas de CDN.
// Worker « legacy » : fonctionne aussi sur les Safari iOS antérieurs à 17.4.
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export { pdfjs };
