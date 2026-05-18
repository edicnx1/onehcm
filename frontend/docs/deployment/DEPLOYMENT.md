# Deployment - CNXOne Paie

## Azure App Service

### Prérequis

- Compte Azure
- Azure CLI installé

### Déploiement

```bash
# Build
npm run build

# Déployer via Azure CLI
az webapp up --name cnxone-paie-frontend --resource-group cnxone-rg
```

### Variables d'environnement

Configurer dans Azure App Service Settings:
- `NEXT_PUBLIC_API_URL`
- `NEXT_PUBLIC_AUTH_URL`
- `NEXT_PUBLIC_CLIENT_ID`
- `NODE_ENV`

## Docker

### Build

```bash
docker build -t cnxone-paie-frontend .
```

### Run

```bash
docker run -p 3000:3000 cnxone-paie-frontend
```

### Docker Compose

```bash
docker-compose up -d
```
