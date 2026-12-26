# 🔥 ÉLAN

> **Transformer l'inspiration en action.**

ÉLAN est un **compagnon intelligent de croissance personnelle et professionnelle** destiné en priorité à la jeunesse africaine.

Son rôle n'est pas de donner davantage d'informations à l'utilisateur, mais de l'aider à :

**Comprendre → Choisir → Apprendre → Appliquer → Suivre → Progresser.**

---

## 🎯 Le problème

Une personne lit un livre, suit une formation ou assiste à un événement inspirant. Elle prend de bonnes résolutions, mais quelques jours ou semaines plus tard, ces résolutions disparaissent.

ÉLAN transforme le savoir en comportement et le comportement en progression durable.

---

## 🧭 Principes produit

1. **Zéro formulaire interminable** — le profil se construit par conversation.
2. **Une chose à la fois** — jamais de surcharge de recommandations.
3. **Le savoir doit produire une action** — chaque contenu mène à une action.
4. **Progression plutôt que perfection** — avancer lentement vaut mieux qu'abandonner.
5. **L'IA accompagne, elle ne commande pas** — l'utilisateur décide.
6. **Le contexte africain compte** — niveau, moyens, ressources réelles.
7. **Construire avant d'optimiser** — outils gratuits ou peu coûteux.

---

## 🚀 Démarrage rapide

```bash
# 1. Installer les dépendances
npm install

# 2. Initialiser la base + les 20 ressources qualifiées
npm run seed

# 3. Lancer le serveur
npm start
```

Puis ouvrir **http://localhost:3000**

> Prérequis : **Node.js 22+** (utilise le module natif `node:sqlite`, aucune compilation native requise).

---

## 🏗️ Architecture

```
UTILISATEUR
     ↓
Interface conversationnelle (web, mobile-first)
     ↓
Moteur ÉLAN (src/engine.js)
     ↓
SQLite (node:sqlite)
     ↓
┌───────────────┬───────────────┐
│ users         │ resources     │
│ profiles      │ journeys      │
│ tasks         │ activities    │
└───────────────┴───────────────┘
```

### Stack

| Couche | Technologie |
|--------|-------------|
| Interface | HTML / CSS / JS vanilla (mobile-first) |
| Serveur | Node.js + Express |
| Base | SQLite via `node:sqlite` (natif) |
| IA | Moteur à règles + LLM Claude sur l'ancrage (`src/llm.js`, optionnel) |

---

## 📁 Structure du projet

```
elan-mvp/
├── src/
│   ├── db.js          # Schéma des 6 tables + mvp_test
│   ├── engine.js      # Cœur : onboarding, reco, tâches, streak, bilan, adaptation
│   ├── reference.js   # Archétypes, blocages, badges, questions
│   ├── prompt.js      # Prompt système ÉLAN (§28) + construction de contexte
│   ├── seed.js        # 20 ressources qualifiées
│   └── server.js      # API Express + tableau admin
├── public/
│   ├── index.html     # Écran principal + chat
│   ├── style.css      # Design chaleureux, mobile-first
│   └── app.js         # Client conversationnel
├── data/              # Base SQLite (générée)
└── package.json
```

---

## ✅ Fonctionnalités du MVP

| Code | Fonctionnalité | Statut |
|------|----------------|--------|
| F01 | Onboarding conversationnel | ✅ |
| F02 | Profil utilisateur dynamique | ✅ |
| F03 | Détection de l'objectif principal | ✅ |
| F04 | Identification du blocage | ✅ |
| F05 | Rythme et préférences | ✅ |
| F06 | Recommandation d'une ressource | ✅ |
| F07 | Découpage en capsules | ✅ |
| F08 | Transformation en micro-action | ✅ |
| F09 | Gestion des tâches | ✅ |
| F10 | Rappels | ✅ |
| F11 | Streak / progression | ✅ |
| F12 | Bilan hebdomadaire | ✅ |
| F13 | Adaptation du parcours | ✅ |
| F14 | Grands Modèles / archétypes | ✅ |
| F15 | Tableau de suivi administrateur | ✅ |

---

## 🔄 Parcours cible

```
ÉLAN → 👋 Conversation → 🎯 Objectif → 🧩 Blocage
     → 👤 Profil dynamique → 🧭 Une recommandation
     → 📚 Capsule → 💡 Question d'ancrage → 🎯 Micro-action
     → 🔔 Rappel → ✅ Action → 🔥 Streak
     → 📊 Bilan hebdomadaire → 🧠 Adaptation IA → 🔁 Nouvelle boucle
```

---

## 🔌 API

| Méthode | Route | Description |
|---------|-------|-------------|
| POST | `/api/session` | Créer/récupérer un utilisateur + démarrer l'onboarding |
| POST | `/api/message` | Envoyer un message à ÉLAN |
| GET | `/api/home/:userId` | Écran principal |
| GET | `/api/profile/:userId` | Profil complet + stats + badges |
| POST | `/api/recommend` | Obtenir une recommandation |
| POST | `/api/capsule` | Ouvrir une capsule |
| POST | `/api/reminder` | Générer un rappel |
| POST | `/api/weekly-review` | Démarrer le bilan |
| POST | `/api/adapt` | Déclencher l'adaptation |
| GET | `/api/admin/overview` | Tableau de bord admin + KPI |
| POST | `/api/admin/mvp-test` | Journal de test |

---

## 🧠 LLM branché sur l'ancrage (optionnel)

Le moteur fonctionne **sans clé API** grâce au système de règles. Le LLM
(Claude) est branché sur **une seule étape** — le rituel d'ancrage, qui
transforme la réponse de l'utilisateur en micro-action concrète — là où il
apporte le plus de valeur (`src/llm.js`).

**Activation :** il suffit de définir la variable d'environnement.

```bash
export ANTHROPIC_API_KEY=sk-ant-...   # active le raffinage LLM de l'ancrage
npm start
```

- **Sans clé** → `isLLMEnabled()` est faux, le moteur à règles prend le relais.
- **Avec clé** → l'ancrage appelle Claude ; **toute erreur** (réseau, quota,
  refus, sortie vide) retombe silencieusement sur les règles. Aucune erreur
  visible côté utilisateur.
- Les micro-actions générées par le LLM sont taguées `source = 'anchor_ai'`
  (vs `'anchor'` pour les règles), pour **comparer les taux de complétion**
  des deux approches dans le tableau admin.

**Modèle :** configurable via `ELAN_LLM_MODEL` (défaut `claude-opus-5-6`).

```bash
# Pour ce cas d'usage (transformation courte, fort volume), un modèle plus
# économique est recommandé en production :
export ELAN_LLM_MODEL=claude-haiku-5-5
```

> ⚠️ Le prompt système (`ELAN_SYSTEM_PROMPT`) et le contexte (`buildContext()`)
> sont dans `src/prompt.js`. L'appel réel passe par le SDK officiel
> `@anthropic-ai/sdk`, chargé paresseusement (aucun impact si la clé est absente).
> Authentification : voir `ant auth login` ou `ANTHROPIC_API_KEY`
> (https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart).

---

## 📊 Tableau de suivi & KPI (§33)

Ouvre **http://localhost:3000/admin.html** — le tableau de bord lit
`/api/admin/overview` et affiche, en priorité, **le seul chiffre qui décide de
la vie du produit : la rétention de retour.**

- **Rétention J1 / J7** — % des utilisateurs *éligibles* (compte ≥ 1 j / ≥ 7 j)
  revenus au moins un jour après l'inscription. Taux affiché `—` tant qu'aucun
  utilisateur n'est éligible (jamais de faux 0 %).
- **Habitude** — nombre d'utilisateurs ayant fait **2+** puis **3+** micro-actions
  (le vrai signal que la boucle « prend »).
- **IA vs règles** — taux de complétion des micro-actions formulées par le LLM
  (`anchor_ai`) comparé à celles formulées par les règles (`anchor`).
- **Activation** — % terminant l'onboarding · **Première action** · **Taux d'action**.
- **Par utilisateur** — inscription, âge du compte, jours actifs, « revenu ? »,
  actions faites.

> 🎯 La bonne façon de s'en servir : mets **10 vrais utilisateurs** dessus,
> puis regarde la colonne « revenu ? » et l'habitude. Pas les features.

---

## 🗺️ Roadmap

- **Phase 0** — Installation, base, tables ✅
- **Phase 1** — Onboarding ✅
- **Phase 2** — Recommandation ✅
- **Phase 3** — Ancrage + micro-action ✅
- **Phase 4** — Rappel, tâche, streak ✅
- **Phase 5** — Bilan, adaptation ✅

---

## 📜 Licence

MIT — © 2026 Aron Prince J. Vodounon

---

**ÉLAN — Transformer l'inspiration en action.**
