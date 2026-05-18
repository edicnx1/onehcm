# Packages Manquants - CNXOne Paie

Ce document liste les packages npm manquants mais essentiels pour la réussite, la sécurité et la robustesse du projet CNXOne Paie.

---

## 🎯 PRIORITÉ ABSOLUE - À INSTALLER EN PREMIER

### Composants Shadcn/UI (Base technique)

**Note:** Shadcn/UI n'est pas un package npm classique. Les composants sont installés individuellement via CLI.

**Commandes d'installation (Base UI - URGENT):**
```bash
npx shadcn-ui@latest add button
npx shadcn-ui@latest add input
npx shadcn-ui@latest add label
npx shadcn-ui@latest add card
npx shadcn-ui@latest add select
npx shadcn-ui@latest add dialog
npx shadcn-ui@latest add dropdown-menu
npx shadcn-ui@latest add avatar
npx shadcn-ui@latest add separator
```

**Commandes d'installation (Formulaires - IMPORTANT):**
```bash
npx shadcn-ui@latest add form
npx shadcn-ui@latest add checkbox
npx shadcn-ui@latest add radio-group
npx shadcn-ui@latest add switch
npx shadcn-ui@latest add textarea
```

**Commandes d'installation (Feedback - IMPORTANT):**
```bash
npx shadcn-ui@latest add toast
npx shadcn-ui@latest add alert
npx shadcn-ui@latest add badge
```

**Commandes d'installation (Tables - IMPORTANT):**
```bash
npx shadcn-ui@latest add table
npx shadcn-ui@latest add pagination
```

**Commandes d'installation (Navigation - RECOMMANDÉ):**
```bash
npx shadcn-ui@latest add tabs
npx shadcn-ui@latest add sheet
npx shadcn-ui@latest add tooltip
```

**Rôle:** Fournir les composants de base avec accessibilité et fonctionnalités pour le Design System.

**Pourquoi priorité absolue:** Ces composants sont la base technique sur laquelle le Design System sera construit. Sans eux, impossible de créer les wrappers du Design System.

**Workflow:**
1. Installer le composant Shadcn/UI via CLI
2. Créer le wrapper dans `src/design-system/components/atoms/`
3. Utiliser uniquement le wrapper dans le code (jamais le composant Shadcn/UI directement)

**Exemple de wrapper:**
```typescript
// src/design-system/components/atoms/Button/index.tsx
import { Button as ShadcnButton } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { colors } from '@/design-system/tokens/colors';

export const Button = ({ className, variant, ...props }) => {
  return (
    <ShadcnButton
      className={cn(
        variant === 'primary' && colors.brandPrimary,
        className
      )}
      {...props}
    />
  );
};
```

---

## 🚨 URGENT - SÉCURITÉ ET VALIDATION

### 1. DOMPurify
**Commande:** `npm install dompurify @types/dompurify`

**Rôle:** Sanitization des inputs utilisateur pour prévenir les attaques XSS (Cross-Site Scripting).

**Pourquoi urgent:** Critique pour la sécurité entreprise. TOUJOURS sanitiser les inputs avant affichage, surtout pour les données venant de l'API .NET.

**Usage:**
```typescript
import DOMPurify from 'dompurify';

const cleanHTML = DOMPurify.sanitize(userInput);
```

---

### 2. zod
**Commande:** `npm install zod`

**Rôle:** Validation de schémas TypeScript-first pour les formulaires et données API.

**Pourquoi urgent:** Indispensable pour la validation côté client et serveur. Utilisé avec react-hook-form.

**Usage:**
```typescript
import { z } from 'zod';

const employeeSchema = z.object({
  email: z.string().email('Email invalide'),
  salary: z.number().min(0, 'Salaire positif requis'),
});
```

---

### 3. react-hook-form
**Commande:** `npm install react-hook-form`

**Rôle:** Gestion performante des formulaires React avec validation intégrée.

**Pourquoi urgent:** Standard de l'industrie pour les formulaires React. Meilleures performances que les solutions alternatives.

**Usage:**
```typescript
import { useForm } from 'react-hook-form';

const { register, handleSubmit } = useForm();
```

---

### 4. @hookform/resolvers
**Commande:** `npm install @hookform/resolvers`

**Rôle:** Intégration de zod avec react-hook-form.

**Pourquoi urgent:** Nécessaire pour utiliser zod comme validateur de react-hook-form.

**Usage:**
```typescript
import { zodResolver } from '@hookform/resolvers/zod';
```

---

### 5. @azure/msal-browser + @azure/msal-react
**Commande:** `npm install @azure/msal-browser @azure/msal-react`

**Rôle:** Authentification Azure AD / Microsoft Entra ID (SSO entreprise).

**Pourquoi urgent:** CNXOne Paie nécessite l'intégration SSO Azure AD pour l'authentification entreprise.

**Usage:**
```typescript
import { PublicClientApplication } from '@azure/msal-browser';
import { MsalProvider } from '@azure/msal-react';
```

---

### 6. date-fns
**Commande:** `npm install date-fns`

**Rôle:** Manipulation de dates légère et moderne.

**Pourquoi urgent:** Indispensable pour la gestion des dates de paie, congés, formations, etc. Plus léger que moment.js.

**Usage:**
```typescript
import { format, addDays, differenceInDays } from 'date-fns';

const formattedDate = format(new Date(), 'dd/MM/yyyy');
```

---

### 7. axios
**Commande:** `npm install axios`

**Rôle:** Client HTTP pour appels API avec intercepteurs, retry logic, et timeout.

**Pourquoi urgent:** Plus robuste que fetch pour les appels API .NET C# avec gestion d'erreurs avancée.

**Usage:**
```typescript
import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  timeout: 10000,
});
```

---

## 🔐 IMPORTANT - SÉCURITÉ AVANCÉE

### 8. crypto-js
**Commande:** `npm install crypto-js @types/crypto-js`

**Rôle:** Chiffrement côté client pour données sensibles (avant envoi serveur).

**Pourquoi important:** Chiffrement des données sensibles avant transmission pour sécurité renforcée.

**Usage:**
```typescript
import CryptoJS from 'crypto-js';

const encrypted = CryptoJS.AES.encrypt(data, secretKey).toString();
```

---

### 9. @microsoft/applicationinsights-web
**Commande:** `npm install @microsoft/applicationinsights-web @microsoft/applicationinsights-react-js`

**Rôle:** Azure Application Insights pour monitoring, logging, et analytics.

**Pourquoi important:** Indispensable pour le monitoring production sur Azure. Logging des erreurs, performances, et événements utilisateur.

**Usage:**
```typescript
import { ApplicationInsights } from '@microsoft/applicationinsights-web';

const appInsights = new ApplicationInsights({ config: { instrumentationKey: '...' } });
```

---

## 🧪 IMPORTANT - TESTING

### 10. @testing-library/react
**Commande:** `npm install -D @testing-library/react @testing-library/jest-dom @testing-library/user-event`

**Rôle:** Tests de composants React avec focus sur l'expérience utilisateur.

**Pourquoi important:** Standard de l'industrie pour les tests React. Tests fiables et maintenable.

**Usage:**
```typescript
import { render, screen } from '@testing-library/react';

render(<EmployeeCard employee={employee} />);
expect(screen.getByText('John Doe')).toBeInTheDocument();
```

---

### 11. jest
**Commande:** `npm install -D jest @jest/globals jest-environment-jsdom ts-jest`

**Rôle:** Framework de tests unitaires JavaScript/TypeScript.

**Pourquoi important:** Indispensable pour les tests unitaires de la logique métier.

**Usage:**
```typescript
import { describe, it, expect } from '@jest/globals';

describe('calculateSalary', () => {
  it('should calculate net salary', () => {
    expect(calculateSalary(5000, 0.2)).toBe(4000);
  });
});
```

---

### 12. @playwright/test
**Commande:** `npm install -D @playwright/test`

**Rôle:** Tests E2E (End-to-End) pour les flux utilisateur complets.

**Pourquoi important:** Tests des workflows critiques (login, validation paie, signature électronique).

**Usage:**
```typescript
import { test, expect } from '@playwright/test';

test('login flow', async ({ page }) => {
  await page.goto('/login');
  await page.fill('input[name="email"]', 'test@example.com');
  await page.click('button[type="submit"]');
  await expect(page).toHaveURL('/dashboard');
});
```

---

### 13. msw
**Commande:** `npm install -D msw`

**Rôle:** Mock Service Worker pour intercepter et mocker les requêtes API dans les tests.

**Pourquoi important:** Indispensable pour tester les composants sans dépendre de l'API backend.

**Usage:**
```typescript
import { rest } from 'msw';

const handlers = [
  rest.get('/api/employees', (req, res, ctx) => {
    return res(ctx.json([{ id: 1, name: 'John' }]));
  }),
];
```

---

## ♿ IMPORTANT - ACCESSIBILITÉ

### 14. @axe-core/react
**Commande:** `npm install @axe-core/react`

**Rôle:** Tests d'accessibilité automatisés (WCAG 2.1 AA).

**Pourquoi important:** Obligatoire pour application entreprise. Tests automatisés des violations d'accessibilité.

**Usage:**
```typescript
import { Axe, AxeResults } from '@axe-core/react';

<Axe>
  <YourComponent />
</Axe>
```

---

## 🌍 IMPORTANT - INTERNATIONALISATION

### 15. next-intl
**Commande:** `npm install next-intl`

**Rôle:** Internationalisation pour Next.js avec support des traductions.

**Pourquoi important:** CNXOne Paie doit supporter le français (principal) et préparer l'anglais pour expansion.

**Usage:**
```typescript
import { useTranslations } from 'next-intl';

const t = useTranslations('auth.login');
return <h1>{t('title')}</h1>;
```

---

## 📊 IMPORTANT - MONITORING ET PERFORMANCE

### 16. @next/bundle-analyzer
**Commande:** `npm install -D @next/bundle-analyzer`

**Rôle:** Analyse de la taille des bundles Next.js pour optimisation.

**Pourquoi important:** Indispensable pour optimiser les performances et réduire le bundle size.

**Usage:**
```javascript
// next.config.js
const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
});
```

---

## 📁 IMPORTANT - UPLOADS DE FICHIERS

### 17. react-dropzone
**Commande:** `npm install react-dropzone`

**Rôle:** Upload de fichiers avec drag & drop et validation.

**Pourquoi important:** Indispensable pour l'upload de documents (contrats, certificats, etc.) vers Azure Blob Storage.

**Usage:**
```typescript
import { useDropzone } from 'react-dropzone';

const { getRootProps, getInputProps } = useDropzone({
  accept: { 'application/pdf': ['.pdf'] },
  maxSize: 10 * 1024 * 1024, // 10MB
});
```

---

## 🎨 RECOMMANDÉ - UX AMÉLIORÉE

### 18. framer-motion
**Commande:** `npm install framer-motion`

**Rôle:** Animations et transitions fluides pour React.

**Pourquoi recommandé:** Améliore l'expérience utilisateur avec des animations professionnelles.

**Usage:**
```typescript
import { motion } from 'framer-motion';

<motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
  <YourComponent />
</motion.div>
```

---

### 19. react-hot-toast
**Commande:** `npm install react-hot-toast`

**Rôle:** Notifications toast légères et personnalisables.

**Pourquoi recommandé:** Feedback utilisateur pour succès/erreurs.

**Usage:**
```typescript
import toast from 'react-hot-toast';

toast.success('Employé créé avec succès');
toast.error('Erreur lors de la création');
```

---

## 🔧 RECOMMANDÉ - QUALITÉ CODE

### 20. prettier
**Commande:** `npm install -D prettier eslint-config-prettier eslint-plugin-prettier`

**Rôle:** Formatting de code automatique et consistant.

**Pourquoi recommandé:** Standardise le style de code dans l'équipe de 3 développeurs.

**Usage:**
```bash
npx prettier --write "src/**/*.{ts,tsx}"
```

---

### 21. husky + lint-staged
**Commande:** `npm install -D husky lint-staged`

**Rôle:** Git hooks pour linting et formatting automatique avant commit.

**Pourquoi recommandé:** Garantit la qualité du code avant chaque commit.

**Usage:**
```bash
npx husky install
npx husky add .husky/pre-commit "npx lint-staged"
```

---

### 22. @commitlint/cli + @commitlint/config-conventional
**Commande:** `npm install -D @commitlint/cli @commitlint/config-conventional`

**Rôle:** Validation des messages de commit (Conventional Commits).

**Pourquoi recommandé:** Standardise les commits pour meilleure collaboration et Azure DevOps integration.

**Usage:**
```bash
git commit -m "feat: add employee creation form"
git commit -m "fix: resolve validation error"
```

---

### 23. @typescript-eslint/eslint-plugin + @typescript-eslint/parser
**Commande:** `npm install -D @typescript-eslint/eslint-plugin @typescript-eslint/parser`

**Rôle:** Règles ESLint spécifiques TypeScript.

**Pourquoi recommandé:** Améliore la détection d'erreurs TypeScript dans ESLint.

---

## 📄 RECOMMANDÉ - EXPORTS

### 24. xlsx
**Commande:** `npm install xlsx`

**Rôle:** Export de données en Excel.

**Pourquoi recommandé:** Export de listes employés, bulletins, etc. en Excel pour les utilisateurs.

**Usage:**
```typescript
import * as XLSX from 'xlsx';

const worksheet = XLSX.utils.json_to_sheet(data);
const workbook = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(workbook, worksheet, 'Employees');
XLSX.writeFile(workbook, 'employees.xlsx');
```

---

## 🛠️ RECOMMANDÉ - UTILITAIRES

### 25. lodash-es
**Commande:** `npm install lodash-es @types/lodash-es`

**Rôle:** Utilitaires JavaScript (debounce, throttle, cloneDeep, etc.).

**Pourquoi recommandé:** Fonctions utilitaires éprouvées pour la logique métier.

**Usage:**
```typescript
import { debounce, cloneDeep } from 'lodash-es';

const debouncedSearch = debounce(searchFunction, 300);
```

---

### 26. nanoid
**Commande:** `npm install nanoid`

**Rôle:** Génération d'IDs uniques sécurisés.

**Pourquoi recommandé:** IDs uniques pour les éléments temporaires, uploads, etc.

**Usage:**
```typescript
import { nanoid } from 'nanoid';

const uniqueId = nanoid(); // "V1StGXR8_Z5jdHi6B-myT"
```

---

### 27. cross-env
**Commande:** `npm install -D cross-env`

**Rôle:** Variables d'environnement cross-platform (Windows/Linux/Mac).

**Pourquoi recommandé:** Indispensable pour les scripts npm sur Windows.

**Usage:**
```json
{
  "scripts": {
    "build": "cross-env NODE_ENV=production next build"
  }
}
```

---

## 📋 RÉCAPITULATIF PAR PRIORITÉ

### 🎯 PRIORITÉ ABSOLUE (Installer en PREMIER)
0. Composants Shadcn/UI (Base technique pour Design System)
   - Base UI: button, input, label, card, select, dialog, dropdown-menu, avatar, separator
   - Formulaires: form, checkbox, radio-group, switch, textarea
   - Feedback: toast, alert, badge
   - Tables: table, pagination
   - Navigation: tabs, sheet, tooltip

### 🚨 URGENT (Installer immédiatement après Shadcn/UI)
1. DOMPurify - Sécurité XSS
2. zod - Validation schémas
3. react-hook-form - Gestion formulaires
4. @hookform/resolvers - Intégration zod
5. @azure/msal-browser + @azure/msal-react - Authentification Azure AD
6. date-fns - Manipulation dates
7. axios - Client HTTP

### 🔐 IMPORTANT (Installer prochainement)
8. crypto-js - Chiffrement
9. @microsoft/applicationinsights-web - Monitoring Azure
10. @testing-library/react - Tests composants
11. jest - Tests unitaires
12. @playwright/test - Tests E2E
13. msw - Mocking API
14. @axe-core/react - Accessibilité
15. next-intl - Internationalisation
16. @next/bundle-analyzer - Analyse bundle
17. react-dropzone - Upload fichiers

### 🎨 RECOMMANDÉ (Installer quand possible)
18. framer-motion - Animations
19. react-hot-toast - Notifications
20. prettier - Formatting
21. husky + lint-staged - Git hooks
22. @commitlint/* - Validation commits
23. @typescript-eslint/* - ESLint TypeScript
24. xlsx - Export Excel
25. lodash-es - Utilitaires
26. nanoid - IDs uniques
27. cross-env - Variables cross-platform

---

## 📦 COMMANDE D'INSTALLATION GROUPÉE

### Étape 1 - Installation Shadcn/UI (PRIORITÉ ABSOLUE):
```bash
# Base UI - URGENT
npx shadcn-ui@latest add button input label card select dialog dropdown-menu avatar separator

# Formulaires - IMPORTANT
npx shadcn-ui@latest add form checkbox radio-group switch textarea

# Feedback - IMPORTANT
npx shadcn-ui@latest add toast alert badge

# Tables - IMPORTANT
npx shadcn-ui@latest add table pagination

# Navigation - RECOMMANDÉ
npx shadcn-ui@latest add tabs sheet tooltip
```

### Étape 2 - Installation urgente (après Shadcn/UI):
```bash
npm install dompurify @types/dompurify zod react-hook-form @hookform/resolvers @azure/msal-browser @azure/msal-react date-fns axios
```

### Installation importante:
```bash
npm install crypto-js @types/crypto-js @microsoft/applicationinsights-web @microsoft/applicationinsights-react-js
npm install -D @testing-library/react @testing-library/jest-dom @testing-library/user-event jest @jest/globals jest-environment-jsdom ts-jest @playwright/test msw @axe-core/react next-intl @next/bundle-analyzer react-dropzone
```

### Installation recommandée:
```bash
npm install framer-motion react-hot-toast xlsx lodash-es @types/lodash-es nanoid
npm install -D prettier eslint-config-prettier eslint-plugin-prettier husky lint-staged @commitlint/cli @commitlint/config-conventional @typescript-eslint/eslint-plugin @typescript-eslint/parser cross-env
```

---

## 📝 NOTES

- Tous les packages doivent être installés avec `npm install` ou `npm install -D` pour devDependencies
- Vérifier les versions compatibles avec Next.js 15 et React 18
- Mettre à jour package.json avec les nouvelles dépendances
- Documenter l'utilisation de chaque package dans docs/operations/
- Tester chaque package avant déploiement en production

---

**Dernière mise à jour:** Avril 2026
**Équipe Frontend CNXOne Paie - 3 développeurs
