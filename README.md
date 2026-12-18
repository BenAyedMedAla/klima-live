# Klima Live

**Le copilote pédagogique temps réel : chaque étudiant signale ce qu'il comprend, le professeur sait quoi clarifier, quand et comment.**

---

## 🔗 Tester en ligne

**[https://klima-live.onrender.com](https://klima-live.onrender.com)**

- **Démo en 1 clic :** cliquez sur **▶ Essayer la démo**. Une classe simulée de 25 étudiants rejoint la séance et un guide vous accompagne pas à pas.
- Hébergement gratuit : le premier chargement peut prendre **~50 s** si le service était en veille.

---

## Parcours de démo (2 minutes)

Le guide en bas à gauche de l'écran professeur coche chaque étape automatiquement :

1. Allez sur la **slide 15 — Gestion des risques de durabilité** (bouton « Y aller »)
2. Observez l'**insight pédagogique** qui apparaît (en quelques secondes, à partir des réactions de la classe)
3. Lancez le **quiz de vérification** depuis l'insight
4. **Révélez la réponse** : la plupart des étudiants confondent risque physique et risque de transition
5. **Partagez l'exemple** aux étudiants : il s'affiche sur tous les téléphones
6. Observez l'**effet avant / après** : la difficulté chute en direct
7. **Terminez la séance** pour voir le récapitulatif imprimable

> 📱 **Pour vivre l'expérience étudiant :** scannez le QR code (bouton « Afficher le QR code ») avec votre téléphone. Vous rejoignez la classe comme un vrai étudiant, à côté des étudiants simulés.

---

## 👥 Tester en conditions réelles (recommandé, ~5 minutes)

La démo simulée montre le produit ; **un test avec de vrais téléphones montre l'expérience**. Rien à installer :

1. **Sur un ordinateur**, ouvrez [https://klima-live.onrender.com](https://klima-live.onrender.com) et cliquez sur **« Lancer une session »** (séance réelle, sans étudiants simulés). Projetez l'écran ou mettez-le en plein écran.
2. **Avec au moins 3 téléphones** (les vôtres, ceux de collègues), **scannez le QR code** (« Afficher le QR code ») ou saisissez le code de séance, puis entrez un **prénom différent** sur chacun : vous avez une classe. *(Il faut au moins 3 réponses pour qu'un insight soit jugé fiable ; à défaut de téléphones, des fenêtres de navigation privée sur l'ordinateur font l'affaire.)*
3. **Jouez une séance en accéléré :**
   - avancez dans le PDF avec les flèches du clavier : les slides suivent instantanément sur les téléphones ;
   - sur les téléphones, répondez au feu de compréhension : 🟢 sur certains, 🟠 / 🔴 sur d'autres ; la barre de compréhension et la carte des slides réagissent en direct ;
   - allez sur la **slide 15**, mettez la plupart des téléphones en 🔴 et posez une question depuis un téléphone (ex. « Une taxe carbone, c'est un risque physique ou de transition ? ») : le professeur est **notifié** et un **insight** apparaît ;
   - **votez** pour la question depuis les autres téléphones, lancez le **quiz** depuis l'insight, répondez depuis chaque téléphone (en vous trompant exprès sur certains), **révélez**, puis **partagez l'exemple** ;
   - repassez les téléphones en 🟢 : l'**avant / après** se met à jour ;
   - **terminez la séance** : chaque téléphone affiche son bilan, le professeur obtient le **récapitulatif imprimable**.

> 💡 Astuce : vous pouvez combiner les deux. Le bouton **« Simulation »** dans l'en-tête ajoute 25 étudiants simulés à une séance où de vrais téléphones sont déjà connectés.

---

## Captures d'écran

| Professeur — slide 15, insight et quiz en direct | Étudiant — mobile |
|---|---|
| ![Vue professeur sur la slide 15 avec l'insight de clarification et les barres du quiz](docs/screenshots/01-professeur-slide15.jpg) | ![Vue étudiant mobile avec le quiz révélé et la carte « Le professeur précise »](docs/screenshots/02-etudiant-mobile.jpg) |

| Avant / après la clarification | Récapitulatif de séance |
|---|---|
| ![Insight résolu montrant la baisse de difficulté avant / après](docs/screenshots/03-avant-apres.jpg) | ![Page de récapitulatif de fin de séance](docs/screenshots/04-recapitulatif.jpg) |

---

## Le problème

- En cours, le professeur ne sait pas **qui décroche, sur quelle slide, ni pourquoi** : les étudiants en difficulté se taisent.
- Les questions arrivent trop tard (ou jamais), et les vraies confusions restent invisibles jusqu'à l'examen.
- Même quand le malaise se voit, le professeur n'a pas le temps d'en diagnostiquer la cause en pleine séance.

## La réponse : 3 niveaux

| Niveau | Ce que fait Klima Live |
|---|---|
| **1. Capter** | Feu de compréhension par slide (🟢 je comprends / 🟠 pas sûr / 🔴 perdu), questions anonymes votées par la classe, quiz flash en un clic. |
| **2. Comprendre** | **Teaching Intelligence** : un moteur de règles croise signaux, questions et réponses au quiz avec une **base de connaissances du cours** (notions, confusions fréquentes, distracteurs de quiz reliés à chaque confusion). Il produit des **insights actionnables, justifiés par des chiffres** (« 65 % de la classe en difficulté », « 3 questions évoquent… », « 39 % ont choisi le distracteur lié à la confusion X »). |
| **3. Agir et mesurer** | Partage de l'explication sur les écrans des étudiants, **mesure avant / après** de la difficulté, **récapitulatif de séance** (slides à retravailler, ce qui a fonctionné, questions sans réponse) pour préparer le cours suivant. |

---

## Pourquoi un moteur de règles plutôt qu'une IA générative en temps réel

- **Explicable :** chaque insight affiche ses preuves chiffrées. Le professeur sait *pourquoi* on lui suggère d'agir.
- **Fiable :** aucune hallucination possible devant une classe ; les suggestions viennent d'un contenu validé.
- **Instantané et gratuit :** fonctions pures exécutées à chaque événement, sans latence réseau ni coût par requête.
- **Contrôlé pédagogiquement :** les seuils, confusions et explications sont maîtrisés par l'équipe pédagogique.

👉 L'IA générative a toute sa place **en amont** : générer automatiquement la base de connaissances (notions, confusions, quiz, exemples) à partir de n'importe quel PDF de cours, que l'enseignant relit et valide avant la séance.

---

## Lancer en local

**Prérequis :** Node.js 20 ou plus.

```bash
npm install
npm run dev
```

- Professeur : http://localhost:5173 → « Lancer une session » ou « ▶ Essayer la démo »
- Étudiants : ouvrez d'autres onglets (ou une fenêtre privée) sur `http://localhost:5173/join/<CODE>`, ou scannez le QR code depuis un téléphone sur le même réseau
- L'API et Socket.IO tournent sur le port 3001 (proxifiés par Vite)

**Production** (un seul port, client buildé servi par Express) :

```bash
npm run build && npm start      # http://localhost:3001 (variable PORT respectée)
```

**Tests du moteur pédagogique :**

```bash
npx tsx server/src/insights.test.ts
```

**Déploiement :** `render.yaml` (Blueprint Render) : build `npm ci --include=dev && npm run build`, démarrage `npm start`, healthcheck `/health`.

---

## Stack technique et choix

| Brique | Choix | Pourquoi |
|---|---|---|
| Front | React + Vite + TypeScript | Démarrage instantané, typage partagé avec le serveur (`shared/types.ts`). |
| Design | Tailwind + tokens Klima | Couleurs et typographies extraites du site Klima School, exposées en variables CSS : aucune couleur en dur dans les composants. |
| PDF | react-pdf / pdf.js | Le support de cours reste le PDF original : rendu fidèle, miniatures, aucun export nécessaire. |
| Temps réel | Node + Express + Socket.IO | WebSocket avec reconnexion automatique ; rooms professeur / étudiants. |
| État | En mémoire | Suffisant pour un prototype ; une séance = une structure, purgée après 6 h d'inactivité. |
| Intelligence | Moteur de règles en fonctions pures | Déterministe, explicable et testable unitairement (`insights.test.ts`). |
| Démo | Simulateur de classe | Les bots passent **par le même code** que les vrais étudiants (`actions.ts`) : ce que l'évaluateur voit est le vrai comportement du produit. |

---

## Architecture

```
klima-live/
├── shared/types.ts            # contrat des événements Socket.IO et des vues
├── server/src/
│   ├── index.ts               # Express + Socket.IO, diffusion des états, /health
│   ├── state.ts               # séances en mémoire, sérialisation par rôle
│   ├── actions.ts             # mutations communes (signal, question, vote, quiz)
│   ├── insights.ts            # Teaching Intelligence (règles pures) + tests
│   ├── knowledge.ts           # accès à la base de connaissances du cours
│   ├── data/course-knowledge.json
│   ├── simulator.ts           # classe simulée (bots)
│   ├── recap.ts               # récapitulatif de fin de séance
│   └── courses.ts             # catalogue des supports (PDF local, Drive prévu)
└── client/src/
    ├── pages/                 # Landing, TeacherPage, StudentPage, RecapPage
    ├── components/            # PDF, panneaux professeur, cartes étudiant, guide de démo
    └── styles/theme.css       # tokens de marque Klima
```

```mermaid
flowchart LR
    T[Professeur<br/>navigateur] -- "goto, quiz, partage…" --> S
    E[Étudiants<br/>téléphones] -- "signal, question, vote, réponse" --> S
    B[Classe simulée] -- "mêmes actions" --> S
    S[Serveur Node<br/>Socket.IO] --> R{{"Recalcul des insights<br/>à chaque événement"}}
    R --> S
    S -- "snapshot complet professeur" --> T
    S -- "snapshot personnel par étudiant" --> E
```

Chaque événement modifie l'état de la séance, le serveur recalcule les statistiques et les insights, puis diffuse un **instantané complet** à chacun : vue complète pour le professeur, vue personnelle (sans les données des autres) pour chaque étudiant. Pas de synchronisation incrémentale à déboguer, et une reconnexion récupère simplement le dernier instantané.

---

## Intégration Google Drive (prévue)

Volontairement non implémentée dans le temps imparti, mais l'architecture est prête :

- `server/src/courses.ts` décrit chaque support avec une `source` ; une entrée `source: 'gdrive'` porterait un `driveFileId`.
- L'enseignant se connecte avec **OAuth Google** et sélectionne un support depuis un **dossier partagé** de l'école (Drive API `files.list`).
- Le serveur expose `/api/courses/:id/pdf`, qui télécharge le fichier (`files.get?alt=media`) et le met en cache. **Le client ne change pas** : il lit toujours `pdfUrl`.

---

## Avec plus de temps

- **Persistance** (PostgreSQL pour l'historique, Redis pour l'état chaud) et **historique multi-séances** d'un même cours.
- **Génération assistée par IA de la base de connaissances** depuis le PDF, validée par l'enseignant.
- **Connexion Google Drive** et **SSO école**.
- **Analytics par étudiant** pour un suivi individualisé (avec consentement, conforme RGPD).
- **Mode asynchrone** : révision après le cours, centrée sur les slides difficiles.
- **Accessibilité (WCAG)** approfondie et **tests E2E** (Playwright).
- **Multi-instances** avec l'adapter Socket.IO Redis.

---

## Temps passé

Environ **3 h**, développé avec **Claude Code** (l'usage de l'IA étant encouragé par le sujet). Les décisions produit et pédagogiques sont celles de l'auteur.

---

*Mohamed — décembre 2026*
