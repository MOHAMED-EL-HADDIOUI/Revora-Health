<p align="center">
  <a href="#-démarrage-rapide">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="client/public/logo-full-dark.svg">
      <img src="client/public/logo-full.svg" alt="Revora Health" width="460">
    </picture>
  </a>
</p>

<p align="center">
  <strong>La tour de contrôle des refus de prise en charge et des autorisations préalables.</strong><br>
  Un cockpit unique pour les équipes de facturation et de révision clinique — dossiers, échéances, documents, IA d'aide à la préparation et piste d'audit complète.
</p>

<p align="center">
  <img alt="Statut" src="https://img.shields.io/badge/statut-prototype%20démo-1b7b79">
  <img alt="IA" src="https://img.shields.io/badge/IA-mock%C3%A9e%20localement-102e52">
  <img alt="Soumissions" src="https://img.shields.io/badge/soumissions-SIMULATION-52708f">
  <img alt="Interface" src="https://img.shields.io/badge/interface-fr%20·%20en%20·%20es-5ac1b1">
  <img alt="pnpm" src="https://img.shields.io/badge/pnpm-10.34.5-17446f">
  <img alt="CI" src="https://img.shields.io/badge/CI-check%20·%20test%20·%20build-0c2340">
</p>

---

## ✨ Le produit

Revora Health centralise ce qui, aujourd'hui, se perd entre boîtes mail, tableurs et fax : les **refus de remboursement** et les **autorisations préalables**. Chaque dossier suit un cycle de vie strict, chaque action laisse une trace, chaque échéance est visible avant d'être dépassée.

| Domaine | Ce que livre Revora | Garde-fou principal |
|---|---|---|
| 🔐 **Accès** | Utilisateur authentifié, organisations, memberships et rôles | L'organisation active est résolue **côté serveur** avant chaque procédure protégée |
| 📁 **Dossiers** | Refus, autorisations, 15 états, échéances et tâches | Toutes les transitions passent par un **graphe métier** validé (`assertCaseTransition`) |
| 📄 **Documents** | Validation MIME/taille, stockage objet, accès temporaire | Clés préfixées par organisation, accès journalisés, aucune clé en clair en base |
| 🤖 **IA** | Classification, extraction, analyse, preuve manquante, brouillon, règle, synthèse | **Mock exclusif** — sorties Zod, `sources` et `warnings` obligatoires, provenance horodatée |
| 📨 **Appels** | Historique de versions, approbation, soumission | La soumission exige un brouillon stocké au statut `approved` + clé d'idempotence |
| 🧾 **Audit** | Accès, transitions, approbations, soumissions | Écriture append-only dans `auditLogs`, isolée par organisation |
| 🌍 **Internationalisation** | Français, anglais, espagnol, formats localisés, overrides éditoriaux | Fuseau IANA par organisation, paramètre `?lang=`, permissions d'administration |

> ⏳ Les indicateurs d'échéance (`overdue`, `urgent ≤ 24 h`, `due_soon ≤ 7 j`) et les escalades sont calculés dans le domaine. `tasks.evaluateEscalations` **propose** des rappels — le MVP n'exécute jamais d'action automatique.

## ⚠️ Périmètre de simulation

> **Ce projet est un prototype de démonstration.** Aucun fournisseur d'IA, payeur, EHR, EDI ou réseau de soumission réel n'est appelé. Toute soumission est libellée **SIMULATION** dans l'interface et côté serveur ; les dossiers, règles et tâches du tableau de bord sont des données synthétiques qui ne représentent aucune personne, aucun payeur ni aucune prestation réelle.

## 🚀 Démarrage rapide

Prérequis : **Node.js ≥ 20** et **pnpm** (le champ `packageManager` fixe la version `10.34.5`).

```bash
pnpm install     # installe les dépendances (le patch wouter et les overrides s'appliquent)
pnpm dev         # serveur Express + Vite, scan de port depuis 3000
```

Ouvrez ensuite l'application à la racine. En production :

```bash
pnpm build       # bundle client (Vite) + serveur (esbuild)
pnpm start       # NODE_ENV=production node dist/index.js
```

| Commande | Effet |
|---|---|
| `pnpm check` | Vérification TypeScript (`tsc --noEmit`) |
| `pnpm test` | Suite Vitest — domaine, escalades, mock IA, i18n |
| `pnpm check:i18n` | Parité des catalogues `fr`/`en` et clés utilisées côté client |
| `pnpm format` | Prettier sur l'ensemble du dépôt |
| `pnpm db:push` | Génère et applique les migrations Drizzle (requiert `DATABASE_URL`) |

> 💡 Sans `DATABASE_URL`, l'application démarre quand même : les lectures s'appuient sur les données de démonstration, les écritures nécessitent un MySQL réel.

## 🧱 Architecture

**Un seul processus, deux applications.** Express sert le client (middleware Vite en dev, `dist/public` en prod) et monte l'API tRPC sur `/api/trpc`.

```mermaid
flowchart LR
  C[Client React 19 · tRPC · Tailwind] -->|/api/trpc| R[Routeurs tRPC<br/>system · auth · revora]
  R -->|membership + permission + Zod + audit| S[Services<br/>aiProvider mock · realtime SSE · documentAccess]
  S --> D[(MySQL · Drizzle)]
  S --> O[(Stockage objet<br/>URLs présignées)]
```

Quelques invariants qui structurent le code :

- **Multi-tenant partout** — chaque procédure passe par `requireOrganization(userId, orgId, permission)` ; toute requête en base filtre par `organizationId`.
- **Machine à états** — les 15 statuts d'un dossier et leurs transitions légales vivent dans `server/domain.ts` ; aucune transition ne contourne le graphe.
- **Chaîne d'approbation** — un appel ne part en (simulation de) soumission qu'après un brouillon versionné, approuvé via la permission `case:approve`, avec clé d'idempotence UUID.
- **IA branchable** — les routeurs appellent le singleton `ai` (`server/services/aiProvider.ts`), jamais le mock directement ; un futur fournisseur ne remplacerait qu'un fichier, avec sorties toujours Zod-validées et sourcées.
- **Documents sous scellé** — dépôt via URL présignée côté serveur, lecture via URL temporaire re-vérifiée ; les références en base sont des jetons opaques, jamais de clés en clair.

## 🔒 Sécurité

L'authentification repose sur le socle OAuth du projet (cookie de session signé). Les durcissements en place :

- **Limitation de débit** par groupe de routes et **same-origin enforcement** sur les requêtes non sûres (`server/_core/index.ts`).
- **Cookies** `HttpOnly` + `SameSite=Lax` + `Secure` sur requête chiffrée.
- **Traçabilité** — les mutations sensibles écrivent dans `auditLogs`, sans contenu clinique brut.
- **Supply chain pnpm** — `minimumReleaseAge: 10080` (aucun paquet de moins de 7 jours), `trustPolicy: no-downgrade`, `blockExoticSubdeps`, overrides de sécurité et patch `wouter@3.7.1` dans `pnpm-workspace.yaml`.
- **Audit documenté** — voir `SECURITY_AUDIT_2026-08-15.md` ; ses invariants sont à préserver sur toute modification auth / headers / stockage.

Avant un usage opérationnel restent à mener : fournisseur d'identité entreprise, véritable flux d'invitation, politiques de conservation, chiffrement de bout en bout des données sensibles et validation de l'architecture par les équipes conformité et sécurité.

## 🌍 Langues, formats et liens partageables

Interface disponible en **français**, **anglais** et **espagnol**. Résolution de la langue : paramètre d'URL (`?lang=fr`, `?lang=en`, `?lang=es`) → préférence locale → langue du navigateur. L'attribut `document.documentElement.lang` est synchronisé pour l'accessibilité.

Les montants, dates et heures sont formatés selon la langue active et le **fuseau IANA de l'organisation** (validé côté serveur, journalisé). Les propriétaires et administrateurs disposent d'une interface éditoriale de traductions ; les overrides passent par des procédures protégées, tracent dans l'audit et sont poussés aux clients connectés via SSE. Dans la démonstration, les modifications locales restent une prévisualisation.

## 🗺️ Feuille de route

- [ ] Fournisseur d'identité entreprise + invitations réelles
- [ ] Persistance complète des dossiers et transitions (au-delà des données de démo)
- [ ] Connecteurs serveurs pour l'IA, les payeurs et l'EDI — interfaces uniquement, sorties Zod sourcées
- [ ] Conteneurisation (Dockerfile) et tests e2e
- [ ] Tâches planifiées ré-exécutables sans doublon pour les relances et escalades

## 🤝 Contribution

1. `pnpm install` puis travailler sur une branche.
2. Chaîne de qualité avant toute PR : `pnpm check` → `pnpm test` → `pnpm build` (reproduite par la CI GitHub Actions).
3. Toute nouvelle procédure Revora suit le motif existant : **gate de membership → validation Zod → journal d'audit**, avec une permission dédiée dans `server/domain.ts`.
4. Les chaînes visibles passent par `t()` ; chaque clé est ajoutée aux trois catalogues.

## 👤 Auteur

**Mohamed El Haddioui**

[![LinkedIn](https://img.shields.io/badge/LinkedIn-profil-0A66C2?logo=linkedin&logoColor=white)](https://www.linkedin.com/in/mohamed-el-haddioui-ba8ba8170/)
[![Portfolio](https://img.shields.io/badge/Portfolio-mohamedelhaddioui.netlify.app-1b7b79?logo=netlify&logoColor=white)](https://mohamedelhaddioui.netlify.app/)
[![Email](https://img.shields.io/badge/Email-mohamedelhaddiouioffcile@gmail.com-D14836?logo=gmail&logoColor=white)](mailto:mohamedelhaddiouioffcile@gmail.com)
[![GitHub](https://img.shields.io/badge/GitHub-Revora--Health-10233e?logo=github&logoColor=white)](https://github.com/MOHAMED-EL-HADDIOUI/Revora-Health)

## 📄 Licence

MIT

---

<p align="center">
  <img src="client/public/logo.svg" alt="Revora Health" width="48"><br>
  <sub>Revora Health — prototype de démonstration. Aucune décision clinique, juridique ou soumission réelle n'est produite.</sub>
</p>
