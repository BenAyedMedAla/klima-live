/**
 * Identité étudiant persistée.
 * - sessionStorage : propre à l'onglet, survit au rechargement (2 onglets = 2 étudiants).
 * - localStorage : repli quand l'onglet a été fermé puis rouvert (spec : studentId persistant).
 */
const key = (code: string) => `klima-live:student:${code.toUpperCase()}`;

export interface StoredStudent {
  studentId: string;
  name: string;
}

function read(store: Storage, code: string): StoredStudent | null {
  try {
    const raw = store.getItem(key(code));
    return raw ? (JSON.parse(raw) as StoredStudent) : null;
  } catch {
    return null;
  }
}

export function loadStudent(code: string): StoredStudent | null {
  return read(sessionStorage, code) ?? read(localStorage, code);
}

/** Identité de cet onglet uniquement (rejoindre automatiquement après un rechargement). */
export function loadTabStudent(code: string): StoredStudent | null {
  return read(sessionStorage, code);
}

export function saveStudent(code: string, s: StoredStudent) {
  const v = JSON.stringify(s);
  sessionStorage.setItem(key(code), v);
  localStorage.setItem(key(code), v);
}

export function clearStudent(code: string) {
  sessionStorage.removeItem(key(code));
  localStorage.removeItem(key(code));
}
