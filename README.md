# Klima Live

Compagnon de classe en temps réel pour Klima School : le professeur projette un PDF, les étudiants suivent les slides sur leur téléphone.

## Lancer

```bash
npm install
npm run dev          # serveur :3001 + client Vite :5173  → http://localhost:5173
npm run build && npm start   # production : tout sur http://localhost:3001 (PORT configurable)
```

## Structure

- `server/` Express + Socket.IO (TypeScript via tsx), état en mémoire (`state.ts`), catalogue (`courses.ts`)
- `client/` Vite + React + Tailwind + react-pdf ; tokens de marque dans `client/src/styles/theme.css`
- `shared/types.ts` contrat des événements socket
- `assets/`, `pdf/` sources originales (logo, cours)

## Marque

Couleurs et polices extraites du CSS Webflow de klimaschool.com : navy `#070935`, bleu `#3B41B6`, vert menthe `#63F9CF`, beige `#F3F4EF` ; Hedvig Letters Serif (titres), Inter (texte), DM Mono (codes/étiquettes).
