# Getting Started - CNXOne Paie

## Prérequis

- Node.js 18+
- npm ou yarn
- Git

## Installation

```bash
# Cloner le repository
git clone <repository-url>
cd cnxone-frontend

# Installer les dépendances
npm install

# Configurer les variables d'environnement
cp .env.example .env.local
# Éditer .env.local avec vos valeurs

# Lancer le serveur de développement
npm run dev
```

## Scripts

- `npm run dev` - Serveur de développement
- `npm run build` - Build production
- `npm run start` - Serveur production
- `npm run lint` - Linting ESLint
- `npm run format` - Formatting Prettier
- `npm run test` - Tests unitaires
- `npm run test:e2e` - Tests E2E
