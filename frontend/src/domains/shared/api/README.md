# API Generation avec Orval

Ce dossier contient la configuration pour la génération automatique des clients API et des types TypeScript depuis la documentation Swagger/OpenAPI du backend.

## Structure

```
src/domains/shared/api/
├── swagger.json          # Spécification OpenAPI/Swagger du backend
├── generated.ts          # Fichier généré automatiquement par orval (NE PAS MODIFIER)
└── README.md             # Cette documentation
```

## Configuration

Le fichier `orval.config.ts` à la racine du projet configure la génération:

```typescript
import { defineConfig } from 'orval';

export default defineConfig({
  api: {
    output: 'src/domains/shared/api/generated.ts',
    input: './src/domains/shared/api/swagger.json',
    hooks: {
      afterAllFilesWrite: 'prettier --write',
    },
    options: {
      axios: true,
    },
  },
});
```

## Scripts NPM

- `npm run api:generate` - Génère les clients API depuis swagger.json local
- `npm run api:download` - Télécharge le swagger.json depuis le backend
- `npm run api:update` - Télécharge et génère en une seule commande

## État Actuel: Placeholder

Actuellement, le fichier `swagger.json` est un **placeholder** car l'API backend .NET C# n'est pas encore déployée.

## Procédure pour passer à l'API réelle

### 1. Backend déployé avec Swagger

Lorsque l'équipe backend aura déployé l'API avec la documentation Swagger:

1. **Vérifier l'URL de la documentation Swagger**
   - Demander à l'équipe backend l'URL du swagger.json
   - Exemple: `https://api.cnxone-paie.seeg.sn/swagger/v1/swagger.json`

2. **Mettre à jour le script api:download**

   Dans `package.json`, modifier l'URL:

   ```json
   "api:download": "curl -o src/domains/shared/api/swagger.json https://VOTRE-API-URL/swagger/v1/swagger.json"
   ```

3. **Télécharger la spécification**

   ```bash
   npm run api:download
   ```

4. **Générer les clients API**

   ```bash
   npm run api:generate
   ```

5. **Vérifier le fichier généré**
   - Ouvrir `src/domains/shared/api/generated.ts`
   - Vérifier que les types et hooks sont générés correctement

### 2. Intégration dans le pipeline CI/CD (Azure DevOps)

Ajouter une étape dans le pipeline pour mettre à jour automatiquement l'API:

```yaml
- script: |
    npm run api:update
  displayName: 'Update API clients from Swagger'
  condition: and(succeeded(), eq(variables['Build.SourceBranch'], 'refs/heads/develop'))
```

### 3. Utilisation des hooks générés

Une fois généré, orval crée des hooks React Query pour chaque endpoint:

```typescript
import {
  useGetEmployees,
  useCreateEmployee,
} from '@/domains/shared/api/generated';

// Récupérer la liste des employés
const { data, isLoading, error } = useGetEmployees();

// Créer un employé
const createEmployee = useCreateEmployee();
const handleSubmit = (data) => {
  createEmployee.mutate(data);
};
```

### 4. Migration des services existants

Remplacer progressivement les services manuels dans `src/domains/[domain]/[subdomain]/services/` par les hooks générés:

**Avant (service manuel):**

```typescript
// src/domains/dch/employees/services/employees.service.ts
export const employeesService = {
  async getAll(): Promise<Employee[]> {
    const response = await axios.get('/api/employees');
    return response.data;
  },
};
```

**Après (hook généré):**

```typescript
// src/domains/dch/employees/hooks/useEmployees.ts
import { useGetEmployees } from '@/domains/shared/api/generated';

export function useEmployees() {
  return useGetEmployees();
}
```

## Avantages de cette approche

1. **Types synchronisés automatiquement** - Plus besoin de maintenir les types manuellement
2. **Clients API générés** - Axios configuré automatiquement avec les bons types
3. **Hooks React Query** - Caching, refetching, optimistic updates automatiques
4. **Zéro maintenance** - Mise à jour automatique quand l'API change
5. **TypeScript strict** - Erreurs de type détectées à la compilation

## Bonnes pratiques

- **NE JAMAIS modifier** `generated.ts` - Il sera écrasé à chaque génération
- **Toujours committer** `swagger.json` après génération pour traçabilité
- **Toujours tester** les hooks générés avant de les utiliser en production
- **Documenter** les endpoints personnalisés dans les commentaires du code
- **Utiliser** les hooks générés dans les composants, pas les services manuels

## Dépannage

### Erreur: "Cannot find module '@/domains/shared/api/generated'"

Solution: Exécuter `npm run api:generate`

### Erreur: "Network error when downloading swagger.json"

Solution: Vérifier que l'URL du backend est correcte et accessible

### Types incorrects après génération

Solution: Vérifier que le swagger.json est valide et à jour

## Contact

Pour toute question sur l'intégration API, contacter l'équipe backend ou le lead frontend.
