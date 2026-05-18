# Fichiers et Dossiers à la Racine - CNXOne Paie

**Date**: Avril 2026  
**Projet**: CNXOne Paie - SEEG  
**Équipe**: 3 développeurs frontend  
**Objectif**: Expliquer le rôle de chaque fichier/dossier à la racine du projet

---

## Table des Matières

1. [Configuration Git](#configuration-git)
2. [Configuration Code Quality](#configuration-code-quality)
3. [Configuration Build & Runtime](#configuration-build--runtime)
4. [Configuration Docker & Deployment](#configuration-docker--deployment)
5. [Configuration IA](#configuration-ia)
6. [Documentation](#documentation)
7. [Dossiers de Code](#dossiers-de-code)
8. [Fichiers de Configuration Divers](#fichiers-de-configuration-divers)

---

## Configuration Git

### .gitignore
**Rôle:** Liste des fichiers et dossiers à ignorer par Git.

**Pourquoi important:** Empêche de commiter des fichiers sensibles (clés API, variables locales) ou générés (node_modules, build).

**Contenu typique:**
- `node_modules/` - Dépendances npm
- `.env.local` - Variables locales sensibles
- `.next/` - Build Next.js
- `dist/` - Build production
- `*.log` - Fichiers de log

**Impact:** Sécurité et taille du repository optimisée.

---

### .gitattributes
**Rôle:** Configuration des attributs Git pour les fichiers.

**Pourquoi important:** Définit comment Git traite certains fichiers (fin de ligne, encodage, diff).

**Contenu typique:**
- `* text=auto` - Conversion automatique fin de ligne
- `*.png binary` - Fichiers binaires
- `*.md text` - Fichiers markdown

**Impact:** Consistance entre Windows/Linux/Mac.

---

### .husky/
**Rôle:** Dossier contenant les Git hooks (scripts exécutés automatiquement).

**Pourquoi important:** Valide le code avant chaque commit/push pour garantir la qualité.

**Fichiers:**
- `pre-commit` - Linting/formatting avant commit
- `commit-msg` - Validation des messages de commit (Conventional Commits)
- `prepare-commit-msg` - Préparation des messages de commit

**Impact:** Empêche les commits de mauvaise qualité.

---

### .commitlintrc.js
**Rôle:** Configuration de Commitlint pour valider les messages de commit.

**Pourquoi important:** Force l'équipe à respecter les Conventional Commits pour une meilleure traçabilité.

**Contenu typique:**
```javascript
module.exports = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'type-enum': [2, 'always', ['feat', 'fix', 'docs', 'style', 'refactor', 'test', 'chore']],
  },
};
```

**Impact:** Messages de commit structurés et cohérents.

---

## Configuration Code Quality

### .eslintrc.js
**Rôle:** Configuration ESLint pour la qualité du code JavaScript/TypeScript.

**Pourquoi important:** Détecte les erreurs, les anti-patterns et force les bonnes pratiques.

**Contenu typique:**
- Règles TypeScript
- Règles React
- Règles Next.js
- Règles accessibilité

**Impact:** Code plus propre et moins d'erreurs en production.

---

### .prettierrc
**Rôle:** Configuration Prettier pour le formatting automatique du code.

**Pourquoi important:** Garantit un style de code uniforme dans toute l'équipe.

**Contenu typique:**
- Indentation (2 espaces)
- Quotes (simples)
- Point-virgule (oui/non)
- Trailing comma

**Impact:** Code lisible et cohérent, moins de conflits Git.

---

### .prettierignore
**Rôle:** Liste des fichiers à ignorer par Prettier.

**Pourquoi important:** Évite de formatter certains fichiers (build, node_modules, etc.).

**Contenu typique:**
- `node_modules/`
- `.next/`
- `dist/`
- `*.min.js`

**Impact:** Performance et évite les modifications inutiles.

---

### .stylelintrc.json
**Rôle:** Configuration Stylelint pour la qualité du CSS/SCSS.

**Pourquoi important:** Détecte les erreurs et les anti-patterns CSS.

**Contenu typique:**
- Règles CSS
- Règles Tailwind
- Règles accessibilité

**Impact:** CSS plus propre et maintenable.

---

### .markdownlint.json
**Rôle:** Configuration Markdownlint pour la qualité des fichiers Markdown.

**Pourquoi important:** Garantit une documentation cohérente et bien formatée.

**Contenu typique:**
- Règles de syntaxe Markdown
- Règles de structure

**Impact:** Documentation professionnelle et lisible.

---

### .editorconfig
**Rôle:** Configuration unifiée pour tous les éditeurs de code.

**Pourquoi important:** Garantit des paramètres cohérents entre VS Code, Cursor, WebStorm, etc.

**Contenu typique:**
- Indentation (2 espaces)
- Encodage (UTF-8)
- Fin de ligne (LF)
- Trim trailing whitespace

**Impact:** Consistance entre éditeurs et développeurs.

---

## Configuration Build & Runtime

### package.json
**Rôle:** Manifeste du projet npm avec les dépendances et scripts.

**Pourquoi important:** Définit les dépendances, scripts de build, et métadonnées du projet.

**Contenu typique:**
- `dependencies` - Dépendances production
- `devDependencies` - Dépendances développement
- `scripts` - Scripts npm (dev, build, test, lint)
- `name`, `version`, `description` - Métadonnées

**Impact:** Gestion des dépendances et automatisation des tâches.

---

### package-lock.json
**Rôle:** Verrouillage des versions exactes des dépendances.

**Pourquoi important:** Garantit que tous les développeurs ont les mêmes versions de dépendances.

**Impact:** Reproductibilité des builds et évite les "works on my machine".

---

### tsconfig.json
**Rôle:** Configuration TypeScript pour la compilation.

**Pourquoi important:** Définit les règles TypeScript strictes et les path aliases.

**Contenu typique:**
- `strict: true` - Mode strict
- `target` - Version ECMAScript cible
- `paths` - Alias d'import (@/components, @/domains, etc.)

**Impact:** Type safety et imports simplifiés.

---

### next.config.js
**Rôle:** Configuration Next.js pour le build et le runtime.

**Pourquoi important:** Configure les optimisations, headers, et path aliases.

**Contenu typique:**
- Path aliases
- Optimisations d'images
- Headers de sécurité
- Rewrites/redirects

**Impact:** Performance et sécurité de l'application.

---

### tailwind.config.ts
**Rôle:** Configuration Tailwind CSS avec les design tokens.

**Pourquoi important:** Définit les couleurs, typographie, espacement personnalisés SEEG.

**Contenu typique:**
- Couleurs SEEG (brand, primary, secondary)
- Typographie (Inter, Roboto)
- Espacement
- Breakpoints

**Impact:** Cohérence visuelle et respect de la charte graphique.

---

### jest.config.js
**Rôle:** Configuration Jest pour les tests unitaires.

**Pourquoi important:** Configure l'environnement de test et les règles de couverture.

**Contenu typique:**
- Environnement jsdom
- Setup files
- Couverture minimale
- Path aliases

**Impact:** Tests unitaires fiables et rapides.

---

### playwright.config.ts
**Rôle:** Configuration Playwright pour les tests E2E.

**Pourquoi important:** Configure les tests end-to-end pour les flux utilisateur.

**Contenu typique:**
- Browsers (Chrome, Firefox, Safari)
- Base URL
- Timeout
- Retries

**Impact:** Tests E2E automatisés pour les workflows critiques.

---

### .env.example
**Rôle:** Template des variables d'environnement requises.

**Pourquoi important:** Documente les variables nécessaires sans exposer les valeurs sensibles.

**Contenu typique:**
- `NEXT_PUBLIC_API_URL=`
- `NEXT_PUBLIC_APP_ENV=`
- `AZURE_TENANT_ID=`

**Impact:** Nouveaux développeurs savent quelles variables configurer.

---

### .env.local
**Rôle:** Variables d'environnement locales (gitignored).

**Pourquoi important:** Contient les valeurs sensibles pour le développement local.

**Contenu typique:**
- Clés API locales
- URLs de développement
- Secrets de développement

**Impact:** Sécurité et flexibilité pour le dev local.

---

### .env.development
**Rôle:** Variables d'environnement pour l'environnement de développement.

**Pourquoi important:** Configuration spécifique à l'environnement de dev.

**Contenu typique:**
- API URL de développement
- Feature flags de dev
- Logging détaillé

**Impact:** Environnement de dev cohérent entre développeurs.

---

### .env.staging
**Rôle:** Variables d'environnement pour l'environnement de staging.

**Pourquoi important:** Configuration spécifique à l'environnement de pré-production.

**Contenu typique:**
- API URL de staging
- Feature flags de staging
- Monitoring activé

**Impact:** Tests de pré-production réalistes.

---

### .env.production
**Rôle:** Variables d'environnement pour l'environnement de production.

**Pourquoi important:** Configuration spécifique à l'environnement de production.

**Contenu typique:**
- API URL de production
- Optimisations activées
- Sécurité maximale

**Impact:** Configuration production sécurisée et optimisée.

---

### .env.test
**Rôle:** Variables d'environnement pour les tests.

**Pourquoi important:** Configuration spécifique pour l'exécution des tests.

**Contenu typique:**
- Mock API URL
- Test database
- Logging minimal

**Impact:** Tests isolés et reproductibles.

---

## Configuration Docker & Deployment

### Dockerfile
**Rôle:** Image Docker pour la production.

**Pourquoi important:** Définit l'environnement de production pour le déploiement sur Azure App Service.

**Contenu typique:**
- Multi-stage build
- Node.js Alpine
- Build Next.js
- Expose port 3000
- Non-root user

**Impact:** Déploiement reproductible et sécurisé sur Azure.

---

### Dockerfile.dev
**Rôle:** Image Docker pour le développement.

**Pourquoi important:** Environnement de développement conteneurisé.

**Contenu typique:**
- Node.js
- Hot-reload
- Volumes pour le code

**Impact:** Environnement de dev cohérent pour l'équipe.

---

### docker-compose.yml
**Rôle:** Orchestration Docker pour le développement local.

**Pourquoi important:** Lance tous les services nécessaires (frontend, backend, db) avec une seule commande.

**Contenu typique:**
- Service frontend
- Service backend
- Service database
- Volumes
- Réseaux

**Impact:** Développement local simplifié.

---

### docker-compose.prod.yml
**Rôle:** Orchestration Docker pour la production.

**Pourquoi important:** Déploiement production avec tous les services.

**Contenu typique:**
- Services production
- Configuration optimisée
- Sécurité renforcée

**Impact:** Déploiement production automatisé.

---

### .dockerignore
**Rôle:** Liste des fichiers à ignorer lors du build Docker.

**Pourquoi important:** Réduit la taille de l'image Docker et évite d'inclure des fichiers inutiles.

**Contenu typique:**
- `node_modules/`
- `.git/`
- `.next/`
- `*.md`

**Impact:** Build Docker plus rapide et image plus légère.

---

### .nvmrc
**Rôle:** Version Node.js recommandée pour le projet.

**Pourquoi important:** Garantit que tous les développeurs utilisent la même version Node.js.

**Contenu typique:**
```
20.11.0
```

**Impact:** Évite les problèmes de compatibilité Node.js.

---

### .node-version
**Rôle:** Alternative à .nvmrc pour certains outils.

**Pourquoi important:** Compatible avec d'autres gestionnaires de versions Node.js.

**Impact:** Flexibilité dans le choix du gestionnaire de versions.

---

## Configuration IA

### .windsurfrules
**Rôle:** Règles principales pour tous les outils IA (Windsurf, Cursor, etc.).

**Pourquoi important:** Guide l'IA sur comment coder dans le projet (structure DDD, conventions, sécurité).

**Contenu typique:**
- Structure de dossiers DDD
- Conventions de nommage
- Règles TypeScript strictes
- Règles React
- Règles Tailwind
- Règles de sécurité

**Impact:** Code généré par l'IA conforme aux standards du projet.

---

### .cursorrules
**Rôle:** Règles spécifiques pour Cursor (éditeur IA).

**Pourquoi important:** Améliore la qualité du code généré par Cursor.

**Contenu typique:**
- Règles de code
- Conventions
- Best practices

**Impact:** Expérience Cursor optimisée pour le projet.

---

### .ai-system-prompt.md
**Rôle:** Prompt système global pour tous les outils IA.

**Pourquoi important:** Définit le contexte projet, le rôle IA, et les contraintes.

**Contenu typique:**
- Contexte CNXOne Paie
- Rôle de l'IA
- Contraintes techniques
- Contraintes métier

**Impact:** Comportement IA cohérent et adapté au projet.

---

### .ownership
**Rôle:** Déclare la propriété des fichiers pour éviter les conflits IA.

**Pourquoi important:** Prévient les conflits entre les 3 développeurs et les outils IA.

**Contenu typique:**
```json
{
  "dev1": ["src/domains/dch/*"],
  "dev2": ["src/domains/paie/*"],
  "dev3": ["src/domains/employee/*"]
}
```

**Impact:** Réduction des conflits et meilleure collaboration.

---

### .ai-communication
**Rôle:** Journal des modifications IA pour traçabilité.

**Pourquoi important:** Historique des changements IA pour résolution de conflits et review.

**Contenu typique:**
- Date et auteur
- Fichiers modifiés
- Raison du changement
- IA utilisée

**Impact:** Traçabilité et résolution de conflits facilitée.

---

### prompts/
**Rôle:** Dossier contenant les prompts réutilisables pour l'IA.

**Pourquoi important:** Centralise les prompts pour les tâches courantes (code review, refactor, tests).

**Fichiers:**
- `code-review.md` - Prompt pour code review
- `refactor.md` - Prompt pour refactoring
- `test-generation.md` - Prompt pour génération de tests

**Impact:** Productivité IA améliorée et résultats cohérents.

---

## Documentation

### docs/
**Rôle:** Dossier centralisé pour toute la documentation du projet.

**Pourquoi important:** Documentation organisée par catégories pour une navigation facile.

**Sous-dossiers:**
- `architecture/` - Documentation architecture (ARCHITECTURE.md, API_INTEGRATION.md, SEEG_ARCHITECTURE.md)
- `design/` - Documentation design system (DESIGN_SYSTEM.md, color-palette.md, typography-scale.md, etc.)
- `ai/` - Documentation IA (AI_CONFLICT_PREVENTION.md, AI_TEAM_CONFIGURATION.md)
- `project/` - Documentation projet (README.md, CONTRIBUTING.md, CHANGELOG.md, MVP_DOCUMENTATION.md, etc.)
- `standards/` - Documentation standards (FICHIERS_STANDARDS.md)
- `operations/` - Documentation opérations (DEPLOYMENT.md, TROUBLESHOOTING.md, SECURITY.md, etc.)
- `reference/` - Documentation référence (Question_AI.txt)

**Impact:** Documentation accessible et bien organisée pour l'équipe.

---

### tokens/
**Rôle:** Tokens design en JSON pour les outils externes.

**Pourquoi important:** Export des design tokens pour les outils de design et les outils IA.

**Fichiers:**
- `colors.json` - Couleurs
- `typography.json` - Typographie
- `spacing.json` - Espacement
- `index.json` - Export global

**Impact:** Intégration design-to-code facilitée.

---

### scripts/
**Rôle:** Scripts utilitaires pour l'automatisation.

**Pourquoi important:** Automatise les tâches répétitives (migration, génération, nettoyage).

**Fichiers:**
- `migrate.sh` - Migration de structure
- `generate-types.sh` - Génération de types
- `clean.sh` - Nettoyage
- `analyze-screenshot.ts` - Analyse de screenshots pour IA

**Impact:** Productivité améliorée et erreurs humaines réduites.

---

## Dossiers de Code

### src/
**Rôle:** Dossier principal contenant tout le code source de l'application.

**Pourquoi important:** Séparation claire entre code source et fichiers de configuration.

**Sous-dossiers:**
- `app/` - Next.js App Router (pages et routes)
- `domains/` - Domain-Driven Design (dch, paie, employee, shared)
- `components/` - Composants UI génériques (ui, layouts, shared)
- `design-system/` - Design System complet (tokens, themes, patterns, components)
- `styles/` - Styles globaux (globals.css, variables.css, animations.css)
- `lib/` - Utilitaires (utils, validators, formatters, sanitizers)
- `constants/` - Constantes (routes, api-endpoints, permissions, rbac)
- `config/` - Configuration (app.config.ts, dch.config.ts, paie.config.ts, etc.)
- `middleware.ts` - Next.js middleware
- `data/` - Données mockées (temporaire)
- `providers.tsx` - Providers React

**Impact:** Code organisé selon DDD et maintenable.

---

### public/
**Rôle:** Fichiers statiques servis directement par le serveur.

**Pourquoi important:** Contient les assets statiques accessibles publiquement.

**Sous-dossiers:**
- `assets/` - Assets statiques (images, icons, fonts, documents)
- `design/` - Fichiers design (screenshots, specifications)

**Impact:** Assets optimisés et accessibles.

---

### tests/
**Rôle:** Dossier contenant tous les tests du projet.

**Pourquoi important:** Tests organisés par type et par domaine.

**Sous-dossiers:**
- `unit/` - Tests unitaires (organisés par domain)
- `integration/` - Tests d'intégration
- `e2e/` - Tests end-to-end

**Impact:** Couverture de tests complète et organisée.

---

## Fichiers de Configuration Divers

### .github/
**Rôle:** Configuration GitHub Actions pour CI/CD.

**Pourquoi important:** Automatise le build, test, et déploiement sur GitHub.

**Fichiers:**
- `workflows/ci.yml` - Pipeline CI
- `workflows/cd.yml` - Pipeline CD
- `workflows/lint.yml` - Pipeline linting
- `workflows/test.yml` - Pipeline tests

**Impact:** CI/CD automatisé et qualité garantie.

---

### .azure-pipelines/
**Rôle:** Configuration Azure DevOps pipelines pour CI/CD.

**Pourquoi important:** Automatise le build, test, et déploiement sur Azure DevOps.

**Fichiers:**
- `ci.yml` - Pipeline CI
- `cd.yml` - Pipeline CD
- `templates/` - Templates réutilisables

**Impact:** Intégration Azure DevOps et déploiement Azure.

---

### .vscode/
**Rôle:** Configuration VS Code partagée pour l'équipe.

**Pourquoi important:** Garantit que tous les développeurs ont la même configuration VS Code.

**Fichiers:**
- `settings.json` - Paramètres VS Code
- `extensions.json` - Extensions recommandées
- `launch.json` - Configuration de débogage

**Impact:** Environnement de développement cohérent.

---

#### settings.json

**Rôle:** Paramètres VS Code partagés pour tous les développeurs de l'équipe.

**Pourquoi important:** Garantit que tous les développeurs ont les mêmes paramètres (formatting, linting, TypeScript, etc.) pour une cohérence du code.

**Configuration complète:**

```json
{
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": "explicit",
    "source.organizeImports": "explicit"
  },
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.tabSize": 2,
  "editor.insertSpaces": true,
  "typescript.tsdk": "node_modules/typescript/lib",
  "typescript.enablePromptUseWorkspaceTsdk": true,
  "typescript.preferences.importModuleSpecifier": "relative",
  "eslint.validate": ["javascript", "javascriptreact", "typescript", "typescriptreact"],
  "tailwindCSS.experimental.classRegex": [
    ["cn\\(([^)]*)\\)", "[\"'`]([^\"'`]*).*?[\"'`]"]
  ],
  "cursor.inlayHints.enabled": true,
  "windsurf.enabled": true
}
```

---

#### extensions.json

**Rôle:** Liste des extensions VS Code recommandées pour le projet.

**Pourquoi important:** Garantit que tous les développeurs ont les mêmes extensions installées.

**Extensions obligatoires:**
- `dbaeumer.vscode-eslint` - ESLint
- `esbenp.prettier-vscode` - Prettier
- `bradlc.vscode-tailwindcss` - Tailwind CSS
- `dsznajder.eslint-react-hooks` - React Hooks
- `eamodio.gitlens` - GitLens
- `github.copilot` - GitHub Copilot
- `cursor.cursor-id` - Cursor AI
- `windsurf.windsurf` - Windsurf AI

---

#### launch.json

**Rôle:** Configuration de débogage pour l'application Next.js.

**Pourquoi important:** Permet de déboguer l'application Next.js directement depuis VS Code.

**Configurations principales:**
- Next.js: dev server
- Next.js: debug server-side
- Next.js: debug client-side
- Jest: current file / all tests
- Playwright: current file / all tests

---

### .windsurf/
**Rôle:** Configuration Windsurf (éditeur IA).

**Pourquoi important:** Configuration spécifique pour Windsurf.

**Fichiers:**
- `rules.md` - Règles Windsurf

**Impact:** Expérience Windsurf optimisée.

---

## Résumé

### Fichiers Critiques (À configurer en priorité)
1. `.windsurfrules` - Règles IA
2. `.cursorrules` - Règles Cursor
3. `.ai-system-prompt.md` - Prompt système IA
4. `.ownership` - Propriété fichiers
5. `.ai-communication` - Journal IA
6. `.eslintrc.js` - Qualité code
7. `.prettierrc` - Formatting
8. `tsconfig.json` - TypeScript
9. `tailwind.config.ts` - Design tokens
10. `package.json` - Dépendances

### Fichiers Importants (À configurer ensuite)
1. `.husky/` - Git hooks
2. `.commitlintrc.js` - Validation commits
3. `.vscode/settings.json` - Configuration VS Code
4. `.vscode/extensions.json` - Extensions VS Code
5. `next.config.js` - Configuration Next.js
6. `.env.example` - Template variables

### Fichiers Recommandés (À configurer quand possible)
1. `.editorconfig` - Configuration éditeur
2. `.stylelintrc.json` - Linting CSS
3. `.markdownlint.json` - Linting Markdown
4. `jest.config.js` - Tests unitaires
5. `playwright.config.ts` - Tests E2E

---

**Dernière mise à jour:** Avril 2026
**Équipe Frontend CNXOne Paie - 3 développeurs cnx 4.0
