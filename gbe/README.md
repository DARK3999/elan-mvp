# 🛟 GBÈ

> **Signaler en confidence. Trouver de l'aide.** Outil citoyen contre les violences basées sur le genre (VBG) — Made in Bénin 🇧🇯

GBÈ (« gbè » : *la voix / la vie*, en fon) est une application mobile **simple,
confidentielle et utilisable à la voix**, pensée pour une femme ou un témoin qui
veut **signaler une violence sans être identifié(e)** et **trouver de l'aide près
de chez soi**.

Le projet est conçu pour être porté **avec l'Institut National de la Femme (INF)**
et des organisations partenaires. Voir le dossier dans [`docs/`](docs/).

---

## 🔒 Principes

- **Anonymat par défaut** — aucun compte, aucun nom, aucun numéro, pas de GPS (zone = département seulement).
- **Aucun signalement n'est public** — il part en confidence vers un service d'aide, jamais vers d'autres utilisateurs. **GBÈ n'est pas un réseau social.**
- **Audio-first** — pour les femmes qui ne lisent pas : on peut *parler* au lieu d'écrire.
- **Sécurité d'abord** — bouton de **sortie rapide**, pas de traces visibles, consentement clair.
- **« Ne pas nuire »** — on collecte le minimum, on n'expose personne.

---

## 🧭 Ce que contient le MVP

**Côté utilisatrice** (`/`) :
- Signalement confidentiel : type de violence, zone (facultative), récit écrit **ou vocal**.
- Écran **« Trouver de l'aide »** : numéros d'urgence + guides « que faire » en langage simple.
- **Sortie rapide** (bouton ✕ ou touche Échap) et écran de consentement à la 1re ouverture.

**Côté agent habilité** (`/agent`, protégé par une clé) :
- Liste des signalements reçus (anonymes).
- **Statistiques agrégées** par type et par département — la valeur de pilotage pour l'INF.

> ⚠️ Les numéros (117, ligne verte VBG) et les contenus d'orientation sont des
> **placeholders à valider avec l'INF** avant tout usage réel. Voir
> [`docs/PROTECTION-DONNEES.md`](docs/PROTECTION-DONNEES.md).

---

## 🚀 Démarrage

```bash
cd gbe
npm start            # http://localhost:3100
```

- Espace agent : **http://localhost:3100/agent** — clé de démo : `demo-inf`
  (en production, définir `GBE_AGENT_KEY`).
- Prérequis : **Node.js 18+**. **Aucune dépendance** — modules natifs de Node uniquement.

---

## 🔌 API

| Méthode | Route | Accès | Description |
|---|---|---|---|
| POST | `/api/report` | public | Déposer un signalement (stocké en privé, **jamais** rediffusé) |
| POST | `/api/audio` | public | Déposer un témoignage vocal (URL non devinable) |
| GET | `/api/reports?key=…` | **agent** | Liste + agrégats (clé `GBE_AGENT_KEY` requise) |

Un signalement stocké ne contient **aucune identité** :
```json
{ "id": "uuid", "type": "physique", "zone": "Littoral", "text": "...", "createdAt": 1730000000000 }
```
Types : `physique`, `sexuelle`, `psychologique`, `economique`, `mariage`, `mgf`, `autre`.

---

## 📁 Structure

```
gbe/
├── server.js                 # API privée + statique + espace agent
├── public/
│   ├── index.html            # App utilisatrice (signaler + aide + sortie rapide)
│   ├── agent.html            # Tableau de bord agent (clé requise)
│   ├── style.css             # Design calme, couleurs du Bénin
│   ├── app.js                # Signalement confidentiel, audio natif, sortie rapide
│   ├── sw.js                 # Service worker (coquille hors-ligne)
│   ├── manifest.webmanifest  # PWA installable
│   └── icon.svg
├── docs/                     # Dossier INF : note de cadrage, pitch, protection des données
└── data/                     # reports.json + audio (générés, gitignorés)
```

---

## 🗺️ Roadmap

- **Phase 0 — Cadrage** avec l'INF : valider besoin, éthique, contenus d'orientation.
- **Phase 1 — Pilote** sur 1 à 2 communes (point focal, suivi, retours).
- **Phase 2 — Consolidation** : langues locales (audio), stockage sécurisé, conservation.
- **Phase 3 — Échelle** : extension départementale, interconnexion aux dispositifs nationaux.

---

## 📜 Licence

MIT — © 2026 Aron Prince J. Vodounon

**GBÈ — Signaler en confidence. Trouver de l'aide.**
