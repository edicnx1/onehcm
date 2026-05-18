# ============================================================================
# CNXOne Paie - Règles de Développement pour Outils AI
# ============================================================================
# Ce fichier définit les règles strictes que tous les outils AI doivent respecter
# pour garantir la cohérence du code dans l'équipe de 3 développeurs frontend.
#
# IMPORTANT: CNXOne Paie est une APPLICATION ENTREPRISE (pas grand public)
# - Focus sur sécurité, compliance, audit, intégration systèmes
# - Pas de SEO, social sharing, ou marketing
# - Intégration avec API .NET C# backend
# - RBAC strict avec 6 profils utilisateurs
# - Workflow BPMN à 14 étapes avec approbations
# - Hébergement Azure (Azure DevOps, Azure App Service, Azure Blob Storage)
#
# IMPORTANT: Dans le contexte du monorepo, TOUS les travaux de développement
# frontend doivent se passer UNIQUEMENT dans le dossier frontend/
# - NE JAMAIS modifier les fichiers en dehors du dossier frontend/
# - Le dossier backend/ est géré par l'équipe backend
# - Le dossier racine contient uniquement la configuration du monorepo
# ============================================================================

# ----------------------------------------------------------------------------
# 0. RÈGLES DE COMMUNICATION - OBLIGATOIRES
# ----------------------------------------------------------------------------

# Langue:
# - TOUJOURS répondre en français à l'utilisateur
# - TOUJOURS utiliser le français pour toutes les communications

# Messages de commit:
# - TOUJOURS écrire les messages de commit en français
# - TOUJOURS être détaillé pour faciliter la compréhension des changements
# - NE PAS écrire des messages trop longs (concis mais explicite)
# - Utiliser le format: type: description courte
#   - feat: ajouter la page de connexion
#   - fix: corriger l'erreur de validation
#   - refactor: réorganiser le store de paie
#   - docs: mettre à jour le README
#   - test: ajouter les tests unitaires pour employés
#   - chore: mettre à jour les dépendances

# ----------------------------------------------------------------------------
# 1. STRUCTURE DE DOSSIERS - STRICTE (NOUVELLE ARCHITECTURE DDD)
# ----------------------------------------------------------------------------

# NE JAMAIS modifier la structure de dossiers existante sans approbation
# Structure imposée avec Domain-Driven Design (DDD):

# src/app/                    - Next.js App Router (pages et routes)
#   (auth)/                   - Route group: Authentification (commun)
#     login/
#     mot-de-passe-oublie/
#   (admin)/                  - Route group: ESPACE ADMIN (DCH + PAIE)
#     admin/
#       dashboard/            - Dashboard Admin global
#       dch/                  - Sous-espace DCH - Capital Humain
#         employes/
#         congés/
#         overtime/
#         approbation/          - Approbation données Correspondant RH (HS + Avis Évènement)
#         recrutement/
#         formations/
#         evaluations/
#         administration/
#       paie/                 - Sous-espace PAIE - Interconnecté avec DCH
#         cycles/
#         eva/
#         bulletins/
#         workflow/
#         signatures/
#         virements/
#         administration/
#   (employee)/               - Route group: ESPACE EMPLOYÉ
#     employee/
#       dashboard/            - Dashboard Employé
#       profil/
#       mes-conges/
#       mes-bulletins/
#       mes-formations/
#       mes-evaluations/
#       documents/

# src/domains/                - Domain-Driven Design Structure
#   dch/                      - Domaine DCH - Capital Humain (Admin)
#     employees/              - Sous-domaine Employés
#       components/
#       hooks/
#       services/
#       store/
#       types/
#     leave/                  - Sous-domaine Congés
#       components/
#       hooks/
#       services/
#       store/
#       types/
#     overtime/               - Sous-domaine Heures supplémentaires (Chef Secteur)
#       components/
#       hooks/
#       services/
#       store/
#       types/
#     approbation/            - Sous-domaine Approbation données (Correspondant RH)
#       hooks/                  - useApprobationList.ts
#       services/               - approbation.service.ts (HS + Avis Évènement en attente)
#       types/                  - approbation.types.ts
#     recruitment/            - Sous-domaine Recrutement
#       components/
#       hooks/
#       services/
#       store/
#       types/
#     training/               - Sous-domaine Formations
#       components/
#       hooks/
#       services/
#       store/
#       types/
#     performance/            - Sous-domaine Performance
#       components/
#       hooks/
#       services/
#       store/
#       types/
#   paie/                     - Domaine PAIE - Interconnecté avec DCH (Admin)
#     cycles/                 - Sous-domaine Cycles de paie
#       components/
#       hooks/
#       services/
#       store/
#       types/
#     eva/                    - Sous-domaine EVA (Employee Variable Adjustment)
#       components/
#       hooks/
#       services/
#       store/
#       types/
#     bulletins/              - Sous-domaine Bulletins
#       components/
#       hooks/
#       services/
#       store/
#       types/
#     workflow/               - Sous-domaine Workflow BPMN
#       components/
#       hooks/
#       services/
#       store/
#       types/
#     signatures/             - Sous-domaine Signatures électroniques
#       components/
#       hooks/
#       services/
#       store/
#       types/
#     transfers/              - Sous-domaine Virements bancaires
#       components/
#       hooks/
#       services/
#       store/
#       types/
#   employee/                 - Domaine EMPLOYÉ (Espace Employé)
#     profile/                - Sous-domaine Profil personnel
#       components/
#       hooks/
#       services/
#       store/
#       types/
#     my-leave/               - Sous-domaine Mes congés
#       components/
#       hooks/
#       services/
#       store/
#       types/
#     my-bulletins/           - Sous-domaine Mes bulletins
#       components/
#       hooks/
#       services/
#       store/
#       types/
#     my-training/            - Sous-domaine Mes formations
#       components/
#       hooks/
#       services/
#       store/
#       types/
#     my-performance/         - Sous-domaine Mes évaluations
#       components/
#       hooks/
#       services/
#       store/
#       types/
#     documents/              - Sous-domaine Documents partagés
#       components/
#       hooks/
#       services/
#       store/
#       types/
#   shared/                   - Domaine partagé (Admin + Employé)
#     auth/                   - Authentification
#       components/
#       hooks/
#       services/
#       store/
#       types/
#     employees/              - Employés partagés
#       components/
#       hooks/
#       services/
#       store/
#       types/
#     organizations/          - Organisations/Départements
#       components/
#       hooks/
#       services/
#       store/
#       types/
#     notifications/          - Notifications
#       components/
#       hooks/
#       services/
#       store/
#       types/

# src/components/             - Composants UI génériques
#   ui/                       - Shadcn/UI components (NE PAS MODIFIER)
#   layouts/                  - Layouts globaux
#     MainLayout.tsx
#     Sidebar.tsx
#     Header.tsx
#     AdminLayout.tsx
#     EmployeeLayout.tsx
#   shared/                   - Composants partagés réutilisables
#     LoadingSpinner.tsx
#     ErrorBoundary.tsx
#     EmptyState.tsx
#     ConfirmDialog.tsx

# src/design-system/           - Design System complet
#   tokens/                   - Design Tokens
#     colors.ts
#     typography.ts
#     spacing.ts
#     borders.ts
#     shadows.ts
#     radii.ts
#     transitions.ts
#     z-index.ts
#     breakpoints.ts
#   themes/                    - Thèmes
#     light.ts
#     dark.ts
#   patterns/                 - Patterns de design
#     buttons/
#     forms/
#     cards/
#     navigation/
#     feedback/
#   components/               - Composants design system
#     atoms/                  - Composants atomiques
#       Button/
#       Input/
#       Badge/
#       Icon/
#       Avatar/
#     molecules/              - Composants moléculaires
#       Card/
#       FormField/
#       SearchBar/
#       Dropdown/
#     organisms/              - Composants organismes
#       Header/
#       Sidebar/
#       Table/
#       Modal/
#   templates/                - Templates de page
#     DashboardTemplate/
#     FormTemplate/
#     ListTemplate/
#   utils/                    - Utilitaires design
#     cn.ts
#     responsive.ts
#     accessibility.ts

# src/styles/                 - Styles globaux
#   globals.css
#   variables.css             - Variables CSS (tokens)
#   animations.css

# src/lib/                    - Utilitaires
#   utils.ts
#   validators.ts
#   formatters.ts
#   sanitizers.ts

# src/constants/              - Constantes
#   routes.ts
#   api-endpoints.ts
#   permissions.ts
#   rbac.ts

# src/config/                 - Configuration
#   app.config.ts
#   dch.config.ts
#   paie.config.ts
#   employee.config.ts

# src/data/                   - Données mockées (TEMPORAIRE)
#   mockData.ts

# tests/                      - Tests
#   unit/
#     domains/
#       dch/
#       paie/
#       employee/
#       shared/
#   integration/
#   e2e/

# public/                     - Assets statiques
#   assets/
#     images/
#       logo/
#       illustrations/
#       backgrounds/
#       avatars/
#     icons/
#       custom/
#       lucide/
#     fonts/
#       inter/
#       roboto/
#     documents/
#       contracts/
#       certificates/
#   design/                   - Fichiers design (référence pour IA)
#     screenshots/            - Screenshots des maquettes pour IA
#       pages/                - Screenshots des pages complètes
#       components/           - Screenshots des composants
#       states/               - Screenshots des états
#     specifications/         - Spécifications design (PDF/Docs)
#     assets/                 - Assets fournis par designers

# docs/                       - Documentation complète (organisée par catégorie)
#   architecture/             - Documentation architecture
#   design/                   - Documentation design system
#   ai/                       - Documentation IA
#   project/                  - Documentation projet
#   standards/                - Documentation standards
#   operations/               - Documentation opérations
#   reference/                - Documentation référence

# Règles de création:
# - TOUJOURS créer les composants dans src/domains/[domain]/[subdomain]/components/
# - TOUJOURS créer les hooks dans src/domains/[domain]/[subdomain]/hooks/ avec préfixe "use"
# - TOUJOURS créer les services dans src/domains/[domain]/[subdomain]/services/ avec suffixe ".service.ts"
# - TOUJOURS créer les stores dans src/domains/[domain]/[subdomain]/store/ avec suffixe ".store.ts"
# - TOUJOURS créer les types dans src/domains/[domain]/[subdomain]/types/ avec suffixe ".types.ts"
# - TOUJOURS créer les constantes dans src/constants/
# - TOUJOURS créer la documentation dans docs/ (organisée par catégorie)

# ----------------------------------------------------------------------------
# 2. CONVENTIONS DE NOMMAGE - STRICTES
# ----------------------------------------------------------------------------

# Fichiers:
# - Composants React: PascalCase (EmployeeCard.tsx, PayrollDashboard.tsx)
# - Hooks: camelCase avec préfixe "use" (useEmployees.ts, useAuth.ts)
# - Services: camelCase avec suffixe ".service.ts" (employees.service.ts)
# - Stores: camelCase avec suffixe ".store.ts" (auth.store.ts)
# - Types: PascalCase avec suffixe ".types.ts" (employee.types.ts)
# - Constants: camelCase ou SCREAMING_SNAKE_CASE (apiEndpoints.ts ou API_ENDPOINTS)
# - Utils: camelCase (utils.ts, validators.ts)
# - Design tokens: camelCase (colors.ts, typography.ts)
# - Pages: toujours "page.tsx" dans Next.js App Router

# Variables/Functions:
# - Components: PascalCase (const EmployeeCard: React.FC)
# - Functions: camelCase (function calculateSalary, const handleSubmit)
# - Constants: SCREAMING_SNAKE_CASE (const MAX_HOURS = 168)
# - Interfaces/Types: PascalCase (interface Employee, type PayrollStage)
# - Enums: PascalCase (enum UserRole)
# - Boolean: préfixe "is/has/should" (isLoading, hasPermission, shouldSubmit)
# - Event handlers: préfixe "handle" (handleSubmit, handleInputChange)
# - Callbacks: préfixe "on" (onSubmit, onChange, onEdit)

# Dossiers:
# - Domaines: kebab-case (dch, paie, employee, shared)
# - Sous-domaines: kebab-case (employees, leave, recruitment, training)
# - Composants: PascalCase (EmployeeCard, PayrollDashboard)
# - Pages: kebab-case (employes, congés, recrutement)

# CSS Classes:
# - TOUJOURS utiliser Tailwind CSS classes
# - NE PAS créer de classes CSS custom sauf exception justifiée
# - Utiliser les design tokens du design system

# ----------------------------------------------------------------------------
# 3. ARCHITECTURE EN COUCHES - STRICTE (DDD)
# ----------------------------------------------------------------------------

# Ordre des imports (TOUJOURS respecter cet ordre):
# 1. Imports React/Next.js
# 2. Imports de bibliothèques tierces
# 3. Imports internes (alias @/)
# 4. Imports relatifs (./)
# 5. Types (si séparés)

# Exemple:
# import React from 'react';
# import { useRouter } from 'next/navigation';
# import { useAuthStore } from '@/domains/shared/auth/store/auth.store';
# import { EmployeeCard } from './EmployeeCard';
# import type { Employee } from '@/domains/dch/employees/types/employee.types';

# Architecture des composants (DDD):
# - NE JAMAIS faire d'appels API directs dans les composants
# - TOUJOURS utiliser les services dans src/domains/[domain]/[subdomain]/services/
# - TOUJOURS utiliser les hooks pour la logique métier
# - TOUJOURS utiliser les stores pour l'état global
# - Les composants doivent être "dumb" (affichage uniquement)
# - La logique métier va dans les hooks et services
# - TOUJOURS respecter la séparation des domaines (dch, paie, employee, shared)

# Architecture des services (DDD):
# - UN service par sous-domaine dans src/domains/[domain]/[subdomain]/services/
# - Les services gèrent TOUTES les interactions avec l'API backend
# - Les services NE doivent PAS contenir de logique UI
# - Les services doivent retourner des types TypeScript typés
# - TOUJOURS utiliser les types du sous-domaine correspondant

# Architecture des stores (DDD):
# - UN fichier par store dans src/domains/[domain]/[subdomain]/store/
# - NE PAS fusionner plusieurs stores dans un seul fichier
# - Les stores gèrent l'état global uniquement
# - Utiliser Zustand avec persist middleware si nécessaire
# - NE PAS mettre de logique métier complexe dans les stores
# - Les stores doivent être simples getters/setters

# Architecture des types (DDD):
# - UN fichier par sous-domaine dans src/domains/[domain]/[subdomain]/types/
# - TOUJOURS exporter les types depuis index.ts
# - TOUJOURS utiliser des interfaces pour les objets
# - TOUJOURS utiliser des types pour les unions et enums

# ----------------------------------------------------------------------------
# 4. TYPESCRIPT - STRICT MODE
# ----------------------------------------------------------------------------

# Règles TypeScript (tsconfig.json strict: true):
# - TOUJOURS utiliser des types explicites (pas de any)
# - TOUJOURS typer les props des composants (interface ou type)
# - TOUJOURS typer les retours de fonctions
# - TOUJOURS utiliser des enums pour les valeurs fixes
# - TOUJOURS exporter les types depuis src/domains/[domain]/[subdomain]/types/
# - JAMAIS utiliser "as any" ou "@ts-ignore" sans justification
# - TOUJOURS utiliser "unknown" au lieu de "any" pour les données dynamiques
# - TOUJOURS utiliser les types utilitaires (Pick, Omit, Partial, Required)
# - TOUJOURS utiliser les types génériques pour la réutilisabilité
# - TOUJOURS préférer "interface" pour les objets et "type" pour les unions

# Exemple de composant typé:
# interface EmployeeCardProps {
#   employee: Employee;
#   onEdit?: (id: string) => void;
#   className?: string;
# }
#
# export const EmployeeCard: React.FC<EmployeeCardProps> = ({ employee, onEdit, className }) => {
#   // ...
# };

# Types utilitaires recommandés:
# - Pick<T, K> - Sélectionner certaines propriétés
# - Omit<T, K> - Omettre certaines propriétés
# - Partial<T> - Rendre toutes les propriétés optionnelles
# - Required<T> - Rendre toutes les propriétés obligatoires
# - Readonly<T> - Rendre l'objet en lecture seule
# - Record<K, T> - Créer un type objet avec clés K et valeurs T

# ----------------------------------------------------------------------------
# 5. REACT BEST PRACTICES - MODERN
# ----------------------------------------------------------------------------

# Composants:
# - Utiliser les composants fonctionnels (jamais de classes)
# - Utiliser les hooks React standards (useState, useEffect, etc.)
# - TOUJOURS ajouter les dépendances dans useEffect (exhaustive-deps)
# - TOUJOURS cleanup les effets (return function dans useEffect)
# - Utiliser React.memo pour les composants qui ne re-rendent pas souvent
# - TOUJOURS utiliser key dans les listes (utiliser des IDs uniques, pas d'index)
# - TOUJOURS utiliser les composants du design system quand possible
# - TOUJOURS respecter le principe Single Responsibility

# Props:
# - TOUJOURS typer les props avec interface
# - Utiliser les props par défaut avec valeurs par défaut
# - Éviter de passer des fonctions anonymes comme props (useCallback)
# - TOUJOURS destructurer les props pour la lisibilité
# - TOUJOURS utiliser les props optionnelles avec "?"

# State:
# - Utiliser useState pour l'état local simple
# - Utiliser useReducer pour l'état complexe avec transitions
# - Utiliser les stores Zustand pour l'état global
# - NE PAS utiliser Context pour l'état global (utiliser Zustand)
# - TOUJOURS initialiser l'état avec des valeurs par défaut

# Hooks personnalisés:
# - TOUJOURS créer des hooks personnalisés dans src/domains/[domain]/[subdomain]/hooks/
# - TOUJOURS préfixer les hooks avec "use"
# - TOUJOURS typer les retours des hooks
# - TOUJOURS séparer la logique métier dans les hooks
# - TOUJOURS utiliser les hooks pour la réutilisabilité

# ----------------------------------------------------------------------------
# 6. STYLING - TAILWIND CSS + DESIGN SYSTEM
# ----------------------------------------------------------------------------

# Règles Tailwind:
# - TOUJOURS utiliser les classes utilitaires Tailwind
# - NE PAS écrire de CSS custom dans les composants (sauf exception justifiée)
# - TOUJOURS utiliser les design tokens de src/design-system/tokens/
# - TOUJOURS utiliser les couleurs du design system SEEG:
#   - brand-primary: #0066CC (Bleu SEEG)
#   - brand-secondary: #FF6B00 (Orange SEEG)
#   - semantic-success: #22C55E (Vert)
#   - semantic-warning: #F59E0B (Orange)
#   - semantic-error: #EF4444 (Rouge)
# - Utiliser cn() (clsx + tailwind-merge) pour les classes conditionnelles
# - TOUJOURS utiliser les variants de class-variance-authority pour les composants UI
# - TOUJOURS utiliser les composants du design system (atoms, molecules, organisms)

# Exemple:
# import { cn } from '@/lib/utils';
# import { colors } from '@/design-system/tokens/colors';
#
# const className = cn(
#   'base-class',
#   isActive && 'active-class',
#   'other-class'
# );

# Design System Integration:
# - TOUJOURS utiliser les composants de src/design-system/components/
# - TOUJOURS respecter l'Atomic Design (atoms → molecules → organisms)
# - TOUJOURS utiliser les tokens du design system (couleurs, typographie, espacement)
# - TOUJOURS utiliser les patterns de design (buttons, forms, cards, navigation)
# - NE PAS créer de composants custom si un composant du design system existe

# Screenshots-to-Code avec IA:
# Les screenshots de maquettes vont dans docs/design/screenshots/ (hors public/)
# Ils sont accessibles uniquement à l'équipe via Git — jamais exposés publiquement.
# Pour donner les maquettes à une AI dans Claude :
# → Joindre directement le fichier dans le prompt
# → Ou référencer le chemin local : docs/design/screenshots/pages/eva/

# ----------------------------------------------------------------------------
# 6.5. MOBILE FIRST - PRIORITÉ ABSOLUE
# ----------------------------------------------------------------------------

# Philosophie Mobile First:
# - TOUJOURS concevoir d'abord pour mobile (écrans < 640px)
# - Ensuite adapter pour tablette (640px - 1024px)
# - Enfin adapter pour desktop (> 1024px)
# - NE JAMAIS commencer par desktop et "shrink" pour mobile
# - L'expérience mobile doit être complète, pas une version réduite

# Breakpoints standard (Tailwind):
# - sm: 640px (petits mobiles en paysage, tablettes portrait)
# - md: 768px (tablettes)
# - lg: 1024px (petits laptops, tablettes paysage)
# - xl: 1280px (desktops)
# - 2xl: 1536px (grands écrans)
# - TOUJOURS utiliser ces breakpoints dans src/design-system/tokens/breakpoints.ts

# Ordre de développement Mobile First:
# 1. Concevoir l'UI pour mobile d'abord (layout vertical simple)
# 2. Tester sur mobile réel ou émulateur
# 3. Adapter pour tablette (layout responsive)
# 4. Adapter pour desktop (layout horizontal multi-colonnes)
# 5. Tester sur tous les breakpoints
# 6. Optimiser la performance mobile

# Patterns Responsive:
# - TOUJOURS utiliser les classes Tailwind responsive (sm:, md:, lg:, xl:, 2xl:)
# - TOUJOURS utiliser flex-col sur mobile, flex-row sur desktop
# - TOUJOURS utiliser stack vertical sur mobile, grid sur desktop
# - TOUJOURS adapter le padding/margin selon les breakpoints
# - TOUJOURS adapter la taille des polices selon les breakpoints

# Exemple de pattern responsive:
# <div className="flex flex-col md:flex-row gap-4 p-4 md:p-8">
#   <div className="w-full md:w-1/2">...</div>
#   <div className="w-full md:w-1/2">...</div>
# </div>

# Touch-Friendly Mobile:
# - TOUJOURS utiliser des targets tactiles minimum 44x44px (Apple HIG)
# - TOUJOURS espacer les boutons minimum 8px
# - TOUJOURS utiliser des inputs avec padding suffisant (min 48px hauteur)
# - TOUJOURS éviter les hover states sur mobile (utiliser active states)
# - TOUJOURS utiliser des dropdowns natives (select) sur mobile
# - TOUJOURS éviter les menus hamburger complexes (préférer bottom navigation)
# - TOUJOURS utiliser des swipe gestures quand approprié

# Navigation Mobile:
# - TOUJOURS utiliser une bottom navigation bar sur mobile
# - TOUJOURS utiliser une sidebar sur desktop
# - TOUJOURS adapter le header pour mobile (compact)
# - TOUJOURS utiliser des tabs pour la navigation secondaire mobile
# - TOUJOURS implémenter le back button natif (history API)
# - TOUJOURS utiliser des modals full-screen sur mobile
# - TOUJOURS éviter les tooltips sur mobile (utiliser des labels directs)

# Performance Mobile:
# - TOUJOURS optimiser le bundle size (< 200KB initial sur mobile)
# - TOUJOURS utiliser le lazy loading pour les composants non critiques
# - TOUJOURS optimiser les images (WebP, compression, srcset)
# - TOUJOURS utiliser le code splitting par route
# - TOUJOURS éviter les animations lourdes sur mobile
# - TOUJOURS utiliser will-change avec modération
# - TOUJOURS viser un Lighthouse Mobile Score > 90
# - TOUJOURS viser un First Contentful Paint < 1.8s sur mobile

# Images Mobile:
# - TOUJOURS utiliser Next.js Image component avec srcset
# - TOUJOURS adapter la taille des images selon les breakpoints
# - TOUJOURS utiliser des formats modernes (WebP, AVIF)
# - TOUJOURS compresser les images (quality 80-90)
# - TOUJOURS utiliser lazy loading pour les images below-the-fold
# - TOUJOURS éviter les images trop lourdes (> 500KB)

# Typography Mobile:
# - TOUJOURS utiliser une taille de police minimum 16px (body)
# - TOUJOURS utiliser un line-height minimum 1.5 pour la lisibilité
# - TOUJOURS adapter la taille des titres selon les breakpoints
# - TOUJOURS utiliser des polices lisibles sur mobile (sans-serif)
# - TOUJOURS éviter les textes trop longs sur une ligne (max 70-80 caractères)
# - TOUJOURS utiliser des contrastes suffisants (WCAG AA 4.5:1)

# Forms Mobile:
# - TOUJOURS utiliser des inputs full-width sur mobile
# - TOUJOURS utiliser des types d'input appropriés (tel, email, number)
# - TOUJOURS activer le correcteur automatique (autocorrect, spellcheck)
# - TOUJOURS utiliser des dropdowns natives (select) sur mobile
# - TOUJOURS éviter les multi-select complexes sur mobile
# - TOUJOURS utiliser des date pickers natives sur mobile
# - TOUJOURS adapter le layout des formulaires (stack sur mobile, grid sur desktop)

# Tables Mobile:
# - TOUJOURS éviter les tables complexes sur mobile
# - TOUJOURS utiliser des card-based layouts sur mobile
# - TOUJOURS transformer les tables en listes sur mobile
# - TOUJOURS utiliser le swipe pour les actions sur mobile
# - TOUJOURS adapter les colonnes (cacher les moins importantes)
# - TOUJOURS utiliser des sticky headers sur mobile

# Testing Mobile:
# - TOUJOURS tester sur mobile réel (iOS et Android)
# - TOUJOURS tester sur émulateurs (Chrome DevTools Device Mode)
# - TOUJOURS tester sur différents tailles d'écran
# - TOUJOURS tester en orientation portrait et paysage
# - TOUJOURS tester avec différents réseaux (3G, 4G, WiFi)
# - TOUJOURS utiliser Lighthouse Mobile pour les audits
# - TOUJOURS tester avec des doigts (pas seulement souris)

# Utilitaires Responsive:
# - TOUJOURS utiliser src/design-system/utils/responsive.ts
# - TOUJOURS créer des hooks personnalisés pour la logique responsive
# - TOUJOURS utiliser useMediaQuery pour les conditions responsive
# - TOUJOURS éviter les window.matchWidth directs (utiliser des hooks)

# Exemple de hook responsive:
# // src/design-system/utils/responsive.ts
# import { useState, useEffect } from 'react';
#
# export function useMediaQuery(query: string): boolean {
#   const [matches, setMatches] = useState(false);
#   useEffect(() => {
#     const media = window.matchMedia(query);
#     setMatches(media.matches);
#     const listener = () => setMatches(media.matches);
#     media.addEventListener('change', listener);
#     return () => media.removeEventListener('change', listener);
#   }, [query]);
#   return matches;
# }

# PWA (Progressive Web App):
# - TOUJOURS préparer l'application pour PWA
# - TOUJOURS créer un manifest.json
# - TOUJOURS créer un service worker pour le cache
# - TOUJOURS implémenter le offline mode
# - TOUJOURS permettre l'installation sur mobile (Add to Home Screen)
# - TOUJOURS utiliser des icons appropriés (192x192, 512x512)

# ----------------------------------------------------------------------------
# 7. GESTION DES FORMULAIRES - MODERN
# ----------------------------------------------------------------------------

# Règles pour les formulaires:
# - Utiliser react-hook-form pour la gestion des formulaires
# - Utiliser zod pour la validation des schémas
# - TOUJOURS typer les formulaires avec TypeScript
# - TOUJOURS afficher les erreurs de validation
# - TOUJOURS désactiver le bouton submit pendant la soumission
# - TOUJOURS utiliser les composants du design system pour les formulaires
# - TOUJOURS valider côté client ET serveur (double validation)
# - TOUJOURS utiliser les patterns de design system pour les formulaires

# Exemple:
# import { useForm } from 'react-hook-form';
# import { zodResolver } from '@hookform/resolvers/zod';
# import { z } from 'zod';
#
# const schema = z.object({
#   email: z.string().email('Email invalide'),
#   password: z.string().min(8, 'Minimum 8 caractères'),
# });
#
# const { register, handleSubmit, formState: { errors } } = useForm({
#   resolver: zodResolver(schema),
# });

# ----------------------------------------------------------------------------
# 8. API BACKEND - GÉNÉRATION AUTOMATIQUE (DDD)
# ----------------------------------------------------------------------------

# APPROCHE: Génération automatique avec Orval depuis Swagger/OpenAPI
# Le frontend utilise orval pour générer automatiquement les clients API
# et les types TypeScript depuis la documentation Swagger du backend.

# Structure des fichiers API:
# src/domains/shared/api/
#   swagger.json          # Spécification OpenAPI/Swagger du backend
#   generated.ts          # Fichier généré automatiquement par orval (NE PAS MODIFIER)
#   README.md             # Documentation détaillée

# Configuration Orval:
# - Fichier de config: orval.config.ts (à la racine du projet)
# - Input: src/domains/shared/api/swagger.json
# - Output: src/domains/shared/api/generated.ts
# - Génère: Types TypeScript + Hooks React Query + Clients Axios

# Scripts NPM:
# - npm run api:generate    - Génère les clients API depuis swagger.json local
# - npm run api:download    - Télécharge le swagger.json depuis le backend
# - npm run api:update      - Télécharge et génère en une seule commande

# Règles pour l'utilisation de l'API générée:
# - TOUJOURS utiliser les hooks générés dans src/domains/shared/api/generated.ts
# - NE JAMAIS modifier le fichier generated.ts (il sera écrasé à chaque génération)
# - TOUJOURS committer swagger.json après génération pour traçabilité
# - TOUJOURS utiliser les hooks React Query générés (ex: useGetEmployees)
# - TOUJOURS remplacer progressivement les services manuels par les hooks générés
# - TOUJOURS tester les hooks générés avant de les utiliser en production

# Procédure de mise à jour (quand l'API backend est déployée):
# 1. Vérifier l'URL du swagger.json auprès de l'équipe backend
# 2. Mettre à jour le script api:download dans package.json avec l'URL correcte
# 3. Exécuter: npm run api:update
# 4. Vérifier le fichier generated.ts
# 5. Tester les hooks générés
# 6. Committer les changements

# Intégration CI/CD (Azure DevOps):
# - Ajouter une étape pour exécuter npm run api:update dans le pipeline
# - Condition: seulement sur la branche develop/main
# - Cela garantit que l'API est toujours synchronisée

# Exemple d'utilisation des hooks générés:
# import { useGetEmployees, useCreateEmployee } from '@/domains/shared/api/generated';
#
# // Récupérer la liste des employés
# const { data, isLoading, error } = useGetEmployees();
#
# // Créer un employé
# const createEmployee = useCreateEmployee();
# const handleSubmit = (data) => {
#   createEmployee.mutate(data);
# };

# Avantages de cette approche:
# - Types synchronisés automatiquement avec l'API backend
# - Clients Axios générés automatiquement
# - Hooks React Query avec caching, refetching, optimistic updates
# - Zéro maintenance manuelle des types
# - Erreurs de type détectées à la compilation

# État actuel: Placeholder
# - Le fichier swagger.json est un placeholder en attente de l'API backend
# - Voir src/domains/shared/api/README.md pour la procédure de transition
# - L'équipe backend doit déployer l'API avec Swagger avant la génération réelle

# ----------------------------------------------------------------------------
# 9. GESTION DE L'ÉTAT - ZUSTAND (DDD)
# ----------------------------------------------------------------------------

# Règles pour les stores (DDD):
# - UN fichier par store dans src/domains/[domain]/[subdomain]/store/
# - Nommer avec suffixe ".store.ts"
# - Utiliser TypeScript strictement
# - Utiliser persist middleware pour la persistance localStorage
# - NE PAS mettre de logique métier complexe dans les stores
# - Les stores doivent être simples getters/setters
# - TOUJOURS utiliser les types du sous-domaine correspondant

# CRITIQUE — Données sensibles dans les stores:
# - NE JAMAIS persister les tokens JWT dans localStorage
# - NE JAMAIS persister les données salariales dans localStorage
# - UTILISER httpOnly cookies pour les tokens (gérés côté serveur)
# - UTILISER persist middleware UNIQUEMENT pour les préférences UI
#   (thème, langue, layout sidebar) — jamais pour des données métier

# Exemple:
# // src/domains/shared/auth/store/auth.store.ts
# import { create } from 'zustand';
# import { persist } from 'zustand/middleware';
# import type { User } from '../types/auth.types';
#
# interface AuthState {
#   user: User | null;
#   setUser: (user: User | null) => void;
# }
#
# export const useAuthStore = create<AuthState>()(
#   persist(
#     (set) => ({
#       user: null,
#       setUser: (user) => set({ user }),
#     }),
#     { name: 'auth-store' }
#   )
# );

# ----------------------------------------------------------------------------
# 10. VALIDATION ET ERROR HANDLING - ROBUST
# ----------------------------------------------------------------------------

# Règles de validation:
# - TOUJOURS valider les inputs utilisateur (côté client)
# - Utiliser zod pour les schémas de validation
# - TOUJOURS afficher les erreurs de validation à l'utilisateur
# - TOUJOURS valider les données avant envoi à l'API
# - TOUJOURS utiliser les validators de src/lib/validators.ts
# - TOUJOURS sanitiser les inputs (DOMPurify pour XSS)

# Règles d'error handling:
# - TOUJOURS utiliser try/catch pour les opérations asynchrones
# - TOUJOURS afficher les erreurs à l'utilisateur (toast ou message)
# - TOUJOURS logger les erreurs dans Azure Application Insights
# - NE PAS laisser les erreurs silencieuses
# - TOUJOURS implémenter Error Boundaries pour les erreurs React
# - TOUJOURS avoir une page error.tsx custom
# - TOUJOURS fournir un moyen de réessayer après erreur

# ----------------------------------------------------------------------------
# 11. PERFORMANCE - OPTIMISATION
# ----------------------------------------------------------------------------

# Règles de performance:
# - Utiliser React.memo pour les composants lourds
# - Utiliser useMemo pour les calculs coûteux
# - Utiliser useCallback pour les fonctions passées comme props
# - Éviter les re-renders inutiles
# - Utiliser le lazy loading pour les routes (Next.js dynamic import)
# - Optimiser les images (Next.js Image component)
# - Utiliser React Query pour le caching des données
# - Utiliser le code splitting pour les gros bundles
# - TOUJOURS mesurer la performance avec Lighthouse
# - TOUJOURS viser un Lighthouse score > 90
# - Utiliser les Web Workers pour les calculs lourds
# - Optimiser les assets (images, fonts, icons)

# ----------------------------------------------------------------------------
# 12. ACCESSIBILITÉ - WCAG 2.1 AA
# ----------------------------------------------------------------------------

# Règles d'accessibilité:
# - TOUJOURS utiliser les balises sémantiques HTML
# - TOUJOURS ajouter des alt text pour les images
# - TOUJOURS utiliser les attributs ARIA quand nécessaire
# - TOUJOURS supporter la navigation clavier
# - TOUJOURS avoir un contraste suffisant (WCAG AA 4.5:1)
# - Utiliser les composants Shadcn/UI (déjà accessibles)
# - TOUJOURS tester avec screen reader (NVDA, JAWS)
# - TOUJOURS tester avec axe-core ou pa11y
# - TOUJOURS avoir des focus indicators visibles
# - TOUJOURS supporter le zoom jusqu'à 200%
# - TOUJOURS utiliser les utilitaires d'accessibilité du design system

# ----------------------------------------------------------------------------
# 13. SÉCURITÉ - PRIORITÉ ABSOLUE ENTREPRISE
# ----------------------------------------------------------------------------

# Règles de sécurité (CRITIQUE pour application entreprise):
# - NE JAMAIS stocker de secrets dans le code (utiliser Azure Key Vault)
# - NE JAMAIS exposer de tokens dans le frontend (utiliser httpOnly cookies uniquement)
# - TOUJOURS valider les inputs côté client ET serveur (double validation)
# - TOUJOURS utiliser HTTPS en production avec TLS 1.3 minimum
# - NE JAMAIS faire confiance aux données du frontend (validation serveur OBLIGATOIRE)
# - Utiliser Content Security Policy (CSP) strict
# - TOUJOURS implémenter CSRF protection
# - TOUJOURS utiliser des nonce pour les scripts inline
# - TOUJOURS sanitiser toutes les inputs utilisateur (DOMPurify)
# - NE JAMAIS logger de données sensibles (passwords, tokens, données personnelles)
# - TOUJOURS chiffrer les données au repos et en transit
# - TOUJOURS implémenter rate limiting côté serveur
# - TOUJOURS utiliser des headers de sécurité (X-Frame-Options, X-Content-Type-Options, etc.)
# - TOUJOURS implémenter Subresource Integrity (SRI) pour les scripts externes
# - TOUJOURS utiliser les sanitizers de src/lib/sanitizers.ts

# Données sensibles (RGPD/Lois locales):
# - NE JAMAIS afficher de données sensibles en clair dans les logs
# - TOUJOURS masquer les données personnelles dans les logs (ex: mar***@email.com)
# - TOUJOURS respecter les lois de protection des données (RGPD, lois gabonaises)
# - TOUJOURS implémenter le droit à l'oubli (suppression des données)
# - TOUJOURS obtenir le consentement explicite pour les données personnelles
# - TOUJOURS implémenter la traçabilité des accès aux données sensibles

# ----------------------------------------------------------------------------
# 14. TESTING - STRATÉGIE COMPLÈTE
# ----------------------------------------------------------------------------

# Règles de testing:
# - TOUJOURS écrire des tests unitaires pour la logique métier
# - TOUJOURS écrire des tests pour les composants critiques
# - Utiliser Jest pour les tests unitaires
# - Utiliser React Testing Library pour les tests de composants
# - Utiliser Playwright pour les tests E2E
# - Viser 80% de couverture de code minimum
# - TOUJOURS organiser les tests par domaine (tests/unit/domains/dch/, etc.)
# - TOUJOURS utiliser des mocks pour les appels API
# - TOUJOURS tester les happy paths et les error paths
# - TOUJOURS écrire des tests d'accessibilité (axe-core)
# - TOUJOURS exécuter les tests dans le pipeline CI/CD

# ----------------------------------------------------------------------------
# 15. GIT ET COLLABORATION - AZURE DEVOPS
# ----------------------------------------------------------------------------

# Règles Git:
# - TOUJOURS faire des branches par feature: feature/[nom-feature]
# - TOUJOURS écrire des messages de commit clairs (Conventional Commits):
#   - feat: add login page
#   - fix: resolve validation error
#   - refactor: reorganize payroll store
#   - docs: update README
#   - test: add unit tests for employees
#   - chore: update dependencies
# - TOUJOURS faire une Pull Request avant merge
# - TOUJOURS faire un code review
# - NE JAMAIS merge sans approbation
# - TOUJOURS lier les commits aux Work Items Azure DevOps (#ID)

# Convention de nommage des branches (OBLIGATOIRE - appliquée par hook git):
# - Ce projet est un monorepo partagé avec l'équipe backend.
#   Le scope "frontend-" est OBLIGATOIRE pour distinguer les branches des deux équipes.
# - TOUJOURS utiliser un des formats suivants :
#   - feature/frontend-<nom>  → nouvelle fonctionnalité (ex: feature/frontend-auth)
#   - fix/frontend-<nom>      → correction de bug (ex: fix/frontend-calcul-paie)
#   - hotfix/frontend-<nom>   → correction urgente (ex: hotfix/frontend-login-crash)
#   - develop                 → branche d'intégration (protégée)
#   - staging                 → branche de recette (protégée)
#   - main                    → branche de production (protégée)
# - NE JAMAIS pousser une branche sans le scope "frontend-" (bloqué par .husky/pre-push)
# - NE JAMAIS utiliser des noms génériques (dev, test, wip, temp, mon-nom, etc.)
# - Le nom après "frontend-" doit être en kebab-case et descriptif
# - Pour renommer une branche locale : git branch -m <ancien> feature/frontend-<nouveau>

# Règles de collaboration:
# - TOUJOURS communiquer avant de modifier des fichiers partagés
# - TOUJOURS faire un git pull avant de commencer à travailler
# - Résoudre les conflits avec les autres développeurs
# - NE PAS modifier les fichiers des autres sans permission
# - TOUJOURS respecter les branch policies Azure DevOps
# - TOUJOURS minimum 1 reviewer pour les Pull Requests

# ----------------------------------------------------------------------------
# 16. DOCUMENTATION - DOCS/ ORGANISÉ
# ----------------------------------------------------------------------------

# Règles de documentation:
# - TOUJOURS commenter le code complexe
# - TOUJOURS documenter les fonctions avec JSDoc
# - TOUJOURS mettre à jour la documentation dans docs/ quand on ajoute une feature
# - TOUJOURS documenter les APIs dans les fichiers types
# - NE PAS laisser de code "magique" sans explication
# - TOUJOURS organiser la documentation par catégorie dans docs/:
#   - architecture/ - ARCHITECTURE.md, API_INTEGRATION.md
#   - design/ - DESIGN_SYSTEM.md, design-system-guide.md
#   - ai/ - AI_CONFLICT_PREVENTION.md, AI_TEAM_CONFIGURATION.md
#   - project/ - README.md, CONTRIBUTING.md, CHANGELOG.md
#   - standards/ - FICHIERS_STANDARDS.md
#   - operations/ - DEPLOYMENT.md, SECURITY.md, PERFORMANCE.md
#   - reference/ - Question_AI.txt

# ----------------------------------------------------------------------------
# 17. INTERDICTIONS STRICTES
# ----------------------------------------------------------------------------

# NE JAMAIS faire:
# - NE JAMAIS modifier src/components/ui/ (composants Shadcn de base)
# - NE JAMAIS fusionner plusieurs stores dans un seul fichier
# - NE JAMAIS faire d'appels API directs dans les composants
# - NE JAMAIS utiliser "any" en TypeScript
# - NE JAMAIS hardcoder des URLs ou secrets
# - NE JAMAIS laisser de console.log en production
# - NE JAMAIS modifier les fichiers de configuration sans consensus
# - NE JAMAIS supprimer des fichiers sans vérification
# - NE JAMAIS modifier les mockData sans préparer la transition vers API
# - NE JAMAIS créer des composants dans le mauvais dossier (respecter DDD)
# - NE JAMAIS créer des composants custom si un composant du design system existe
# - NE JAMAIS utiliser de CSS custom sans justification
# - NE JAMAIS ignorer les règles de sécurité
# - NE JAMAIS bypass les branch policies Azure DevOps

# ----------------------------------------------------------------------------
# 18. SPÉCIFICITÉS PROJET CNXONE PAIE (DDD)
# ----------------------------------------------------------------------------

# Workflow BPMN 14 étapes:
# - Les 14 étapes sont définies dans src/domains/paie/workflow/types/workflow.types.ts (enum PayrollStage)
# - NE PAS modifier l'ordre des étapes
# - TOUJOURS respecter les rôles responsables pour chaque étape
# - TOUJOURS utiliser les stores dans src/domains/paie/workflow/store/

# RBAC - Protection des routes (OBLIGATOIRE):
# - TOUJOURS utiliser src/middleware.ts pour protéger les routes par rôle
# - TOUJOURS vérifier le rôle AVANT le rendu de chaque page admin
# - JAMAIS afficher une page admin à un employé, même une seconde
# - Structure des guards :
#   (admin)/  → rôles : ADMIN_SIRH, CHEF_SERVICE, GESTIONNAIRE_PAIE, CORRESPONDANT_RH
#   (employee)/ → rôle : EMPLOYE_SEEG
# - TOUJOURS utiliser src/constants/rbac.ts pour la matrice de permissions
# - TOUJOURS rediriger vers /unauthorized si accès non autorisé (jamais 404)

# RBAC (6 profils utilisateurs):
# - Les rôles sont définis dans src/domains/shared/auth/types/auth.types.ts (enum UserRole)
# - NE PAS ajouter de rôles sans approbation
# - TOUJOURS vérifier les permissions avant d'afficher des fonctionnalités
# - TOUJOURS utiliser useAuthStore dans src/domains/shared/auth/store/

# Validation EVA:
# - Les règles de validation sont dans src/domains/paie/eva/store/eva.store.ts
# - NE PAS modifier les règles de validation sans approbation métier
# - TOUJOURS afficher les erreurs de validation en temps réel

# Signature électronique:
# - Le widget OTP est dans src/domains/paie/signatures/components/ElectronicSignatureWidget.tsx
# - NE PAS modifier la logique OTP sans approbation sécurité
# - TOUJOURS simuler avec le code de démo (000000) en développement

# Design System SEEG:
# - Utiliser les couleurs définies dans src/design-system/tokens/colors.ts
# - TOUJOURS respecter la charte graphique SEEG
# - NE PAS ajouter de couleurs arbitraires
# - TOUJOURS utiliser les screenshots dans public/design/screenshots/ pour référence

# ----------------------------------------------------------------------------
# 19. PRIORITÉS D'IMPLÉMENTATION (DDD)
# ----------------------------------------------------------------------------

# Ordre de priorité pour les nouvelles features:
# 1. Créer les types dans src/domains/[domain]/[subdomain]/types/
# 2. Créer les constantes dans src/constants/
# 3. Créer le service API dans src/domains/[domain]/[subdomain]/services/
# 4. Créer le store dans src/domains/[domain]/[subdomain]/store/
# 5. Créer les hooks dans src/domains/[domain]/[subdomain]/hooks/
# 6. Créer les composants dans src/domains/[domain]/[subdomain]/components/
# 7. Intégrer dans les pages src/app/
# 8. Tester manuellement
# 9. Écrire les tests unitaires dans tests/unit/domains/[domain]/
# 10. Documenter dans docs/

# ----------------------------------------------------------------------------
# 20. GESTION DES CONFLITS D'AI - AUTOMATIQUE
# ----------------------------------------------------------------------------

# Pour éviter les conflits entre les 3 développeurs utilisant AI:
# - TOUJOURS vérifier les fichiers modifiés avant commit
# - TOUJOURS faire un git status avant de commencer
# - TOUJOURS communiquer sur le channel de l'équipe
# - NE PAS laisser l'IA modifier des fichiers partagés sans review
# - TOUJOURS utiliser des branches par feature
# - TOUJOURS faire des petites itérations avec commits fréquents
# - NE PAS accumuler trop de changements sans commit
# - TOUJOURS résoudre les conflits immédiatement
# - L'IA doit respecter automatiquement les restrictions (pas de .ai-config.devX)
# - TOUJOURS utiliser .ownership pour déclarer la propriété des fichiers
# - TOUJOURS logger les modifications IA dans .ai-communication

# Si une IA modifie un fichier partagé:
# 1. Vérifier les modifications
# 2. Communiquer avec l'équipe
# 3. Faire un code review
# 4. Résoudre les conflits ensemble
# 5. Tester avant merge
# 6. Logger dans .ai-communication

# ----------------------------------------------------------------------------
# 21. AZURE DEVOPS INTÉGRATION - HÉBERGEMENT AZURE
# ----------------------------------------------------------------------------

# Work Items et Tâches:
# - TOUJOURS créer un Work Item Azure DevOps avant de commencer une feature
# - TOUJOURS lier les commits aux Work Items (#ID)
# - TOUJOURS mettre à jour le statut du Work Item (New → Active → Resolved → Closed)
# - Utiliser les tags: [feature], [bug], [refactor], [hotfix]
# - TOUJOURS assigner le Work Item au développeur responsable

# Pipelines CI/CD:
# - NE PAS merger si le pipeline CI échoue
# - TOUJOURS attendre que le pipeline build passe avant merge
# - TOUJOURS vérifier les résultats des tests dans le pipeline
# - TOUJOURS corriger les avertissements du pipeline
# - NE PAS déployer sur Azure App Service sans pipeline réussi

# Branch Policies:
# - TOUJOURS respecter les branch policies configurées
# - TOUJOURS faire minimum 1 reviewer pour les Pull Requests
# - NE PAS bypass les branch policies sans approbation du lead
# - TOUJOURS résoudre tous les commentaires avant merge

# Pull Requests:
# - TOUJOURS créer une Pull Request pour chaque feature
# - TOUJOURS utiliser un template de PR description
# - TOUJOURS inclure des screenshots pour les changements UI
# - TOUJOURS tester manuellement avant de demander le review
# - TOUJOURS lier la PR au Work Item correspondant

# Azure Boards:
# - TOUJOURS mettre à jour le sprint board quotidiennement
# - TOUJOURS déplacer les tâches (To Do → In Progress → Done)
# - TOUJOURS estimer les story points lors du sprint planning
# - TOUJOURS signaler les blockers dans Azure Boards

# ----------------------------------------------------------------------------
# 22. INTERNATIONALIZATION (I18N)
# ----------------------------------------------------------------------------

# Règles i18n:
# - TOUJOURS utiliser next-intl pour les traductions
# - NE PAS hardcoder les textes en français dans les composants
# - TOUJOURS créer les fichiers de traduction dans src/locales/
# - TOUJOURS supporter le français (langue principale)
# - TOUJOURS préparer l'anglais pour expansion internationale
# - Utiliser les clés de traduction descriptives (ex: auth.login.title)

# Exemple:
# // src/locales/fr.json
# {
#   "auth": {
#     "login": {
#       "title": "Connexion",
#       "email": "Email",
#       "password": "Mot de passe"
#     }
#   }
# }

# ----------------------------------------------------------------------------
# 23. ERROR BOUNDARIES ET GESTION D'ERREURS
# ----------------------------------------------------------------------------

# Error Boundaries:
# - TOUJOURS envelopper les routes avec Error Boundaries
# - TOUJOURS créer des composants Error Boundary custom
# - TOUJOURS afficher un message d'erreur convivial
# - TOUJOURS permettre à l'utilisateur de réessayer

# Logging:
# - TOUJOURS logger les erreurs dans Azure Application Insights
# - TOUJOURS inclure le contexte utilisateur dans les logs
# - TOUJOURS logger les actions métier importantes
# - NE PAS logger d'informations sensibles (passwords, tokens)

# Page d'erreur:
# - TOUJOURS avoir une page error.tsx custom dans src/app/
# - TOUJOURS avoir une page not-found.tsx custom
# - TOUJOURS fournir un lien vers la page d'accueil

# ----------------------------------------------------------------------------
# 24. LOADING STATES
# ----------------------------------------------------------------------------

# Règles de loading:
# - TOUJOURS afficher un état de chargement pendant les opérations async
# - TOUJOURS utiliser SkeletonLoader pour les listes
# - TOUJOURS utiliser Spinner pour les actions simples
# - TOUJOURS désactiver les boutons pendant le chargement
# - TOUJOURS utiliser React Suspense pour le lazy loading

# Exemple:
# - Utiliser <Suspense fallback={<Skeleton />}> pour les composants lazy
# - Utiliser isLoading state pour les formulaires
# - Utiliser isFetching de React Query pour les données

# ----------------------------------------------------------------------------
# 25. FILE UPLOAD/DOWNLOAD
# ----------------------------------------------------------------------------

# Uploads:
# - TOUJOURS valider le type et la taille des fichiers
# - TOUJOURS afficher une barre de progression
# - TOUJOURS limiter la taille maximale (ex: 10MB)
# - TOUJOURS utiliser Azure Blob Storage pour le stockage
# - TOUJOURS gérer les erreurs d'upload

# Downloads:
# - TOUJOURS générer les PDFs côté serveur (pas côté client)
# - TOUJOURS utiliser des URLs signées pour les fichiers Azure
# - TOUJOURS afficher un message de succès après download
# - TOUJOURS gérer les erreurs de download

# ----------------------------------------------------------------------------
# 26. DATA CACHING STRATEGY - REACT QUERY
# ----------------------------------------------------------------------------

# React Query Caching:
# - TOUJOURS configurer staleTime approprié (ex: 5min pour données dynamiques)
# - TOUJOURS configurer cacheTime (ex: 10min)
# - TOUJOURS utiliser cache invalidation après mutations
# - TOUJOURS utiliser refetchOnWindowFocus: false pour les données sensibles
# - TOUJOURS utiliser select pour transformer les données cachées
# - TOUJOURS utiliser des clés de cache hiérarchiques: ['employees', 'list']
# - TOUJOURS utiliser queryClient.invalidateQueries après mutations

# Cache Keys:
# - TOUJOURS utiliser des clés de cache descriptives
# - TOUJOURS structurer les clés hiérarchiquement: ['employees', 'list']
# - TOUJOURS utiliser queryClient.invalidateQueries après mutations

# ----------------------------------------------------------------------------
# 27. ANALYTICS ET MONITORING - AZURE
# ----------------------------------------------------------------------------

# Analytics:
# - TOUJOURS tracker les événements utilisateur importants
# - TOUJOURS utiliser Azure Application Insights
# - TOUJOURS tracker les erreurs et performances
# - TOUJOURS respecter la confidentialité (GDPR)
# - NE PAS tracker de données sensibles sans consentement

# Monitoring:
# - TOUJOURS surveiller les performances des API calls
# - TOUJOURS surveiller les taux d'erreur
# - TOUJOURS configurer des alertes pour les erreurs critiques
# - TOUJOURS revoir les analytics mensuellement
# - TOUJOURS surveiller les métriques Azure App Service

# ----------------------------------------------------------------------------
# 28. PRINT STYLES - BULLETINS DE PAIE
# ----------------------------------------------------------------------------

# Règles d'impression:
# - TOUJOURS créer des styles @media print pour les bulletins
# - TOUJOURS optimiser pour l'impression PDF
# - TOUJOURS cacher les éléments non nécessaires (sidebar, header)
# - TOUJOURS utiliser print-friendly colors (noir et blanc)
# - TOUJOURS inclure un bouton "Imprimer" sur les bulletins
# - TOUJOURS utiliser les styles de src/styles/animations.css pour l'impression

# ----------------------------------------------------------------------------
# 29. SEARCH ET FILTERING
# ----------------------------------------------------------------------------

# Recherche:
# - TOUJOURS utiliser debounce pour les inputs de recherche (300ms)
# - TOUJOURS afficher les résultats en temps réel
# - TOUJOURS gérer les états: idle, loading, results, no-results, error
# - TOUJOURS supporter la recherche par multiple critères

# Filtres:
# - TOUJOURS persister les filtres dans l'URL (query params)
# - TOUJOURS permettre de réinitialiser les filtres
# - TOUJOURS afficher le nombre de résultats filtrés
# - TOUJOURS utiliser React Query pour les données filtrées

# ----------------------------------------------------------------------------
# 30. AUDIT TRAIL - CRITIQUE ENTREPRISE
# ----------------------------------------------------------------------------

# Audit Logging (OBLIGATOIRE pour compliance légale):
# - TOUJOURS logger TOUTES les actions métier critiques
# - TOUJOURS enregistrer: qui, quand, quoi, pourquoi, depuis où (IP)
# - TOUJOURS logger les modifications de données (before/after)
# - TOUJOURS logger les accès aux données sensibles
# - TOUJOURS stocker les logs dans Azure Application Insights + Azure Blob Storage
# - NE JAMAIS modifier les logs d'audit (immutable, WORM)
# - TOUJOURS chiffrer les logs d'audit au repos
# - TOUJOURS conserver les logs minimum 7 ans (légal)

# Actions à logger (OBLIGATOIRE):
# - Connexion/déconnexion des utilisateurs
# - Création/modification/suppression d'employé
# - Validation de données EVA
# - Exécution du moteur de paie
# - Signature électronique
# - Génération de bulletins
# - Export de données sensibles
# - Changements de permissions
# - Tentatives d'accès non autorisées

# Format des logs d'audit:
# - TOUJOURS utiliser un format structuré (JSON)
# - TOUJOURS inclure: timestamp, userId, action, resource, IP, userAgent
# - TOUJOURS inclure le résultat (success/failure)
# - TOUJOURS inclure les détails contextuels

# ----------------------------------------------------------------------------
# 31. ENVIRONMENT VARIABLES - MULTIPLE ENVIRONMENTS
# ----------------------------------------------------------------------------

# Règles des variables d'environnement:
# - .env.example       → COMMITÉ (template documenté, valeurs vides)
# - .env.local         → GITIGNORED (variables locales du dev uniquement)
# - .env.development   → INJECTÉ par pipeline CI uniquement (jamais commité)
# - .env.staging       → INJECTÉ par pipeline CI uniquement (jamais commité)
# - .env.production    → INJECTÉ par pipeline CI + Azure Key Vault (jamais commité)
# - .env.test          → INJECTÉ par pipeline de tests (jamais commité)
# - TOUJOURS utiliser Azure Key Vault pour les secrets en production
# - TOUJOURS valider les variables au démarrage de l'app

# Variables obligatoires:
# - NEXT_PUBLIC_API_URL
# - NEXT_PUBLIC_APP_ENV (development/staging/production)
# - AZURE_TENANT_ID
# - AZURE_CLIENT_ID (si nécessaire)

# ----------------------------------------------------------------------------
# 32. DOCKER ET CONTAINERIZATION
# ----------------------------------------------------------------------------

# Docker:
# - TOUJOURS avoir un Dockerfile à la racine
# - TOUJOURS utiliser une image Node.js Alpine légère
# - TOUJOURS utiliser multi-stage build pour optimiser la taille
# - TOUJOURS exposer le port 3000
# - TOUJOURS utiliser des builds non-root pour la sécurité

# Docker Compose:
# - TOUJOURS avoir un docker-compose.yml pour le dev local
# - TOUJOURS inclure les services nécessaires (frontend, backend, db)
# - TOUJOURS utiliser des volumes pour le hot-reload
# - TOUJOURS documenter les commandes dans README

# ----------------------------------------------------------------------------
# 33. SSO ET AUTHENTIFICATION ENTREPRISE
# ----------------------------------------------------------------------------

# SSO (Single Sign-On):
# - Préparer l'intégration Azure AD / Microsoft Entra ID
# - TOUJOURS utiliser OAuth 2.0 / OpenID Connect
# - TOUJOURS implémenter SAML 2.0 si requis par l'entreprise
# - NE JAMAIS stocker les credentials utilisateurs
# - TOUJOURS utiliser JWT avec expiration courte
# - TOUJOURS implémenter refresh token rotation
# - TOUJOURS gérer la déconnexion centralisée (logout propagé)

# Authentification Multi-Facteur (MFA):
# - TOUJOURS supporter MFA pour les comptes sensibles
# - TOUJOURS respecter les politiques MFA de l'entreprise
# - TOUJOURS implémenter recovery codes pour MFA

# Gestion des Sessions:
# - TOUJOURS utiliser httpOnly cookies pour les tokens
# - TOUJOURS implémenter timeout de session inactivité (ex: 30 min)
# - TOUJOURS implémenter timeout de session absolue (ex: 8 heures)
# - TOUJOURS invalider les sessions après changement de mot de passe
# - TOUJOURS afficher la dernière connexion et IP

# Intégration LDAP/AD:
# - Préparer la synchronisation avec Active Directory
# - TOUJOURS utiliser les groupes AD pour les permissions
# - TOUJOURS synchroniser les attributs utilisateurs (nom, email, département)
# - TOUJOURS gérer les comptes désactivés AD

# ----------------------------------------------------------------------------
# 34. ACCESSIBILITY (WCAG 2.1 AA)
# ----------------------------------------------------------------------------

# Tests d'accessibilité:
# - TOUJOURS tester avec axe-core ou pa11y
# - TOUJOURS viser le niveau WCAG 2.1 AA
# - TOUJOURS tester avec screen reader (NVDA, JAWS)
# - TOUJOURS tester la navigation clavier complète

# Règles:
# - TOUJOURS utiliser des couleurs avec contraste suffisant (4.5:1)
# - TOUJOURS inclure des alt text pour les images
# - TOUJOURS utiliser les attributs ARIA appropriés
# - TOUJOURS avoir des focus indicators visibles
# - TOUJOURS supporter le zoom jusqu'à 200%

# ----------------------------------------------------------------------------
# 35. COMPLIANCE LÉGALE ET RÉGLEMENTAIRE
# ----------------------------------------------------------------------------

# Compliance (CRITIQUE pour application entreprise):
# - TOUJOURS respecter le RGPD (données personnelles)
# - TOUJOURS respecter les lois du travail gabonaises
# - TOUJOURS respecter les normes comptables locales
# - TOUJOURS conserver les logs d'audit minimum 7 ans (légal)
# - TOUJOURS implémenter la traçabilité complète des données
# - TOUJOURS permettre l'export des données personnelles (droit RGPD)
# - TOUJOURS permettre la suppression des données (droit à l'oubli)

# Archivage légal:
# - TOUJOURS archiver les bulletins de paie minimum 10 ans
# - TOUJOURS archiver les logs d'audit minimum 7 ans
# - TOUJOURS utiliser un format d'archivage non modifiable (WORM)
# - TOUJOURS stocker les archives dans Azure Blob Storage avec immutabilité
# - TOUJOURS indexer les archives pour la recherche légale

# Rapports de compliance:
# - TOUJOURS générer des rapports d'accès aux données
# - TOUJOURS générer des rapports de modifications
# - TOUJOURS générer des rapports d'audit pour les inspecteurs
# - TOUJOURS permettre l'export des rapports en PDF signé

# ----------------------------------------------------------------------------
# 36. SLA ET PERFORMANCE ENTREPRISE
# ----------------------------------------------------------------------------

# SLA (Service Level Agreement):
# - TOUJOURS viser 99.9% de disponibilité (max 43 min downtime/mois)
# - TOUJOURS viser un temps de réponse < 2 secondes
# - TOUJOURS viser un TTFB (Time To First Byte) < 200ms
# - TOUJOURS surveiller les SLA en temps réel
# - TOUJOURS alerter si SLA non respecté

# Performance:
# - TOUJOURS optimiser le bundle size (< 500KB gzipped)
# - TOUJOURS utiliser le lazy loading pour les routes
# - TOUJOURS optimiser les images (WebP, compression)
# - TOUJOURS utiliser le caching CDN (Azure CDN)
# - TOUJOURS implémenter le offline mode (PWA) pour continuité

# Monitoring entreprise:
# - TOUJOURS surveiller les métriques: CPU, mémoire, réseau
# - TOUJOURS surveiller les erreurs et exceptions
# - TOUJOURS configurer des alertes automatiques
# - TOUJOURS avoir des dashboards de monitoring (Azure Monitor)
# - TOUJOURS revoir les métriques hebdomadairement

# ----------------------------------------------------------------------------
# 37. INTÉGRATION SYSTÈMES ERP/HR
# ----------------------------------------------------------------------------

# Intégration ERP:
# - Préparer l'intégration avec le système ERP existant de SEEG
# - TOUJOURS utiliser des API sécurisées pour les échanges ERP
# - TOUJOURS synchroniser les données employés depuis l'ERP
# - TOUJOURS gérer les erreurs de synchronisation ERP
# - TOUJOURS logger tous les échanges avec l'ERP

# Intégration Système RH:
# - Préparer l'intégration avec le système RH de SEEG
# - TOUJOURS synchroniser les congés et absences depuis RH
# - TOUJOURS synchroniser les promotions et changements de poste
# - TOUJOURS gérer les conflits de données entre systèmes

# Intégration Comptabilité:
# - Préparer l'intégration avec le système comptable
# - TOUJOURS exporter les écritures comptables (XML CFONB)
# - TOUJOURS respecter les normes comptables locales
# - TOUJOURS permettre la réconciliation comptable

# Intégration Bancaire:
# - TOUJOURS générer les fichiers de virement bancaire (XML)
# - TOUJOURS respecter les formats bancaires locaux
# - TOUJOURS sécuriser les échanges bancaires (signatures)
# - TOUJOURS tracker les virements et les retours bancaires

# ----------------------------------------------------------------------------
# 38. BACKUP ET RECOVERY ENTREPRISE
# ----------------------------------------------------------------------------

# Backup:
# - TOUJOURS avoir une stratégie de backup des données critique
# - TOUJOURS backup quotidiennement les données critiques (bulletins, logs)
# - TOUJOURS backup horaire pour les données en cours de modification
# - TOUJOURS tester les restores mensuellement
# - TOUJOURS utiliser Azure Backup pour les ressources
# - TOUJOURS stocker les backups dans une région différente (geo-redundant)

# Recovery:
# - TOUJOURS avoir un Disaster Recovery Plan documenté
# - TOUJOURS définir le RTO (Recovery Time Objective) < 4 heures
# - TOUJOURS définir le RPO (Recovery Point Objective) < 1 heure
# - TOUJOURS tester le DR plan trimestriellement
# - TOUJOURS avoir un environnement de DR (Disaster Recovery) synchronisé

# ----------------------------------------------------------------------------
# FIN DES RÈGLES
# ----------------------------------------------------------------------------

# Ces règles doivent être TOUJOURS respectées par tous les outils AI
# et tous les développeurs de l'équipe CNXOne Paie.

# Toute violation de ces règles doit être signalée et corrigée immédiatement.

# Dernière mise à jour: Avril 2026
# Équipe Frontend CNXOne Paie - 3 développeurs
# Projet hébergé sur Azure DevOps
