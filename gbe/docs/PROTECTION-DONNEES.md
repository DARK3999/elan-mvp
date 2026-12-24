# GBÈ — Protection des données & cadre éthique

*Document de travail — à valider avec l'INF, les organisations partenaires et un juriste. Pour un outil VBG, ce cadre n'est pas optionnel : c'est la condition d'un partenariat.*

---

## Principe directeur : « Ne pas nuire »

Toute décision de conception se tranche par une seule question : **est-ce que cela peut mettre une femme en danger ?** En cas de doute, on collecte moins, on expose moins, on protège plus.

## 1. Anonymat par défaut

- **Aucune inscription**, aucun compte, aucun mot de passe.
- **Aucun numéro de téléphone** ni e-mail demandé.
- **Aucun nom** requis pour signaler.
- Aucun identifiant publicitaire ni pistage tiers.

Une utilisatrice doit pouvoir signaler **sans jamais révéler qui elle est**.

## 2. Minimisation des données

On ne collecte que le strict nécessaire au traitement du signalement :

| Donnée | Collectée ? | Pourquoi |
|---|---|---|
| Type de violence | Oui | Orienter et agréger |
| Commune | Oui (commune seulement) | Orienter vers l'aide locale + statistiques |
| Récit / témoignage audio | Optionnel | Comprendre la situation |
| Date approximative | Optionnel | Contexte |
| **Localisation GPS précise** | **Non** | Risque d'identification |
| **Identité, contacts** | **Non** | Risque d'identification |

## 3. Sécurité de l'utilisatrice sur le téléphone

- **Bouton de sortie rapide** : quitte instantanément vers une page neutre.
- **Pas de notification** révélatrice.
- **Pas d'historique** de signalements visible dans l'application.
- Icône et nom discrets.

## 4. Consentement

- Avant tout enregistrement audio ou envoi, un message clair explique **ce qui est collecté, pourquoi, et qui y aura accès**.
- Le consentement est **explicite** et **révocable** (on peut annuler avant l'envoi).
- Langage simple + version audio, pour être compris de toutes.

## 5. Accès, conservation, suppression

- Les signalements sont accessibles **uniquement aux agents habilités** (INF / ONG partenaire), via un tableau de bord privé.
- **Durée de conservation limitée** et définie avec l'INF ; au-delà, suppression ou anonymisation renforcée.
- Les **statistiques agrégées** (par type, par commune) ne contiennent **aucune donnée permettant d'identifier une personne**.
- Transmission chiffrée (HTTPS) ; hébergement sécurisé à définir avec l'INF.

## 6. Ce que GBÈ ne fait pas

- ❌ Ne publie aucun signalement publiquement.
- ❌ Ne nomme, n'accuse et n'expose personne.
- ❌ Ne remplace pas la police, la justice, ni les services de santé — il **oriente** vers eux.
- ❌ Ne garantit pas une réponse d'urgence immédiate : les cas de danger imminent doivent être dirigés vers les numéros d'urgence officiels (affichés en premier dans l'application).

## 7. Points à trancher avec l'INF et un juriste

Nous signalons honnêtement les questions ouvertes, à régler **avant** tout déploiement réel :

1. **Qui traite les signalements**, dans quel délai, selon quel protocole ?
2. **Que fait-on d'un cas de danger imminent** signalé via l'app (escalade, limites) ?
3. **Durée de conservation** exacte et lieu d'hébergement des données.
4. **Cadre légal béninois** applicable (protection des données personnelles ; législation sur les violences faites aux femmes) — à faire valider.
5. **Modération** des témoignages (éviter l'instrumentalisation, protéger les tiers cités).
6. **Responsabilité** en cas de signalement non traité à temps.

> Ces questions ne sont pas des faiblesses du projet : les poser, c'est la preuve d'un projet sérieux. Elles se répondent **avec** l'institution, pas à sa place.

---

*Ce cadre est une base. Il doit être relu et complété par l'INF et un conseil juridique avant toute mise en service auprès de vraies utilisatrices.*
