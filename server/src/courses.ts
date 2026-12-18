import type { Course } from '../../shared/types';

/**
 * Catalogue des cours disponibles.
 *
 * Aujourd'hui : fichiers PDF locaux servis depuis client/public/courses.
 * Demain (source: 'gdrive') : une entrée porterait un `driveFileId`; le serveur
 * l'exposerait via une route `/api/courses/:id/pdf` qui télécharge le fichier
 * avec l'API Google Drive (files.get?alt=media, compte de service) et le met
 * en cache. Le client ne change pas : il lit simplement `pdfUrl`.
 * (Non implémenté volontairement.)
 */
export const COURSES: Course[] = [
  {
    id: 'article29',
    title: 'Finance durable — Article 29 LEC',
    pdfUrl: '/courses/article29.pdf',
    source: 'local',
  },
];

export function getCourse(id: string): Course | undefined {
  return COURSES.find((c) => c.id === id);
}
