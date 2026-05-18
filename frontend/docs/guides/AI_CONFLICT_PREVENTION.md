# CNXOne Paie - Prévention des Conflits IA

**Date**: Avril 2026  
**Projet**: CNXOne Paie - SEEG  
**Équipe**: 3 développeurs frontend  
**Contexte**: 3 développeurs utilisant des IA assistants (Windsurf, Cascade, etc.)

---

## Table des Matières

1. [Problématique](#problématique)
2. [Stratégie Globale](#stratégie-globale)
3. [Mécanisme 1: Fichiers de Propriété](#mécanisme-1-fichiers-de-propriété)
4. [Mécanisme 2: Tags de Responsabilité](#mécanisme-2-tags-de-responsabilité)
5. [Mécanisme 3: Workflow de Modification](#mécanisme-3-workflow-de-modification)
6. [Mécanisme 4: Règles IA pour Fichiers Partagés](#mécanisme-4-règles-ia-pour-fichiers-partagés)
7. [Mécanisme 5: Communication Entre IA](#mécanisme-5-communication-entre-ia)
8. [Mécanisme 6: Git Branches et PR](#mécanisme-6-git-branches-et-pr)
9. [Mécanisme 7: Fichiers de Configuration IA](#mécanisme-7-fichiers-de-configuration-ia)
10. [Scénarios d'Utilisation](#scénarios-dutilisation)

---

## Problématique

**Contexte:**
- 3 développeurs frontend travaillant sur le même projet
- Chaque développeur utilise une IA assistant (Windsurf, Cascade, etc.)
- L'application va beaucoup évoluer en fichiers et fonctionnalités
- Risque de conflits Git et de modifications non coordonnées

**Objectifs:**
1. Empêcher les IA de toucher le travail des autres
2. Éviter les conflits sur les fichiers partagés
3. Maintenir la cohérence du code
4. Respecter les bonnes pratiques de travail en équipe

---

## Stratégie Globale

### Principe: "Propriété Déclarative + Communication Explicite"

Chaque fichier et dossier a un **propriétaire déclaratif**. Les IA doivent:
1. **Vérifier la propriété** avant de modifier
2. **Annoncer les intentions** avant de modifier
3. **Demander la permission** pour les fichiers partagés
4. **Utiliser des patterns de modification sécurisés**

### Architecture de la Solution

```
┌─────────────────────────────────────────────────────────┐
│                    Couche 1: Déclaration                │
│  Fichiers de propriété (.ownership) + Tags dans code    │
└─────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────┐
│                    Couche 2: Configuration IA           │
│  .windsurfrules + .ai-config (par développeur)          │
└─────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────┐
│                    Couche 3: Workflow                    │
│  Vérification → Annonce → Permission → Modification     │
└─────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────┐
│                    Couche 4: Git                         │
│  Branches par tâche + PR + Code Review                  │
└─────────────────────────────────────────────────────────┘
```

---

## Mécanisme 1: Fichiers de Propriété

### Fichier .ownership à la racine

Créer un fichier `.ownership` qui déclare la propriété des dossiers et fichiers.

```yaml
# .ownership - Déclaration de propriété des fichiers
# Format: chemin: propriétaire (dev1, dev2, dev3, shared)

# Fichiers de configuration (shared)
tsconfig.json: shared
next.config.js: shared
tailwind.config.ts: shared
.eslintrc.js: shared
.prettierrc: shared
package.json: shared

# Documentation (shared)
README.md: shared
CONTRIBUTING.md: shared
ARCHITECTURE.md: shared
API_INTEGRATION.md: shared
SECURITY.md: shared

# Domaines (propriété par domaine)
src/domains/dch/: dev1
src/domains/paie/: dev2
src/domains/employee/: dev3
src/domains/shared/: shared

# Composants UI (shared)
src/components/ui/: shared
src/components/layouts/: shared
src/components/shared/: shared

# Services API (shared)
src/services/api/: shared
src/contracts/: shared

# Constants et config (shared)
src/constants/: shared
src/config/: shared

# Routes (propriété par route group)
src/app/(auth)/: shared
src/app/(admin)/admin/dch/: dev1
src/app/(admin)/admin/paie/: dev2
src/app/(employee)/: dev3

# Tests (propriété par domaine)
tests/unit/domains/dch/: dev1
tests/unit/domains/paie/: dev2
tests/unit/domains/employee/: dev3
tests/unit/domains/shared/: shared
```

### Règle pour les IA

**AVANT de modifier un fichier, l'IA DOIT:**

1. Lire le fichier `.ownership`
2. Vérifier si le fichier est:
   - `shared` → Demander permission explicitement
   - `devX` → Vérifier si l'utilisateur actuel est devX
3. Si le fichier n'est pas dans `.ownership` → Demander avant de modifier

**Exemple de prompt pour l'IA:**

```
Tu vas modifier un fichier. AVANT de modifier:
1. Lis le fichier .ownership à la racine du projet
2. Vérifie le propriétaire du fichier que tu vas modifier
3. Si le propriétaire est "shared", demande explicitement la permission
4. Si le propriétaire est un autre développeur, refuse de modifier
5. Si le propriétaire est l'utilisateur actuel, tu peux modifier
```

---

## Mécanisme 2: Tags de Responsabilité

### Tags dans les fichiers

Ajouter des tags de responsabilité en haut des fichiers pour indiquer le propriétaire.

```typescript
/**
 * @file EmployeeCard.tsx
 * @domain dch
 * @owner dev1
 * @last-modified 2026-04-23 by dev1
 * @description Composant carte employé pour le domaine DCH
 */

import React from 'react';
// ...
```

### Tags pour les fichiers partagés

```typescript
/**
 * @file auth.service.ts
 * @domain shared
 * @owner shared
 * @last-modified 2026-04-23 by dev2
 * @description Service d'authentification partagé entre tous les domaines
 * @modification-rules: Toute modification doit être annoncée dans le canal #shared-files
 */

import axios from 'axios';
// ...
```

### Règle pour les IA

**L'IA DOIT:**

1. Lire les tags du fichier avant de modifier
2. Vérifier le tag `@owner`
3. Si `@owner` est `shared`:
   - Vérifier le tag `@modification-rules`
   - Suivre les règles de modification
4. Si `@owner` est un autre développeur:
   - Refuser de modifier
5. Mettre à jour le tag `@last-modified` après modification

---

## Mécanisme 3: Workflow de Modification

### Workflow en 4 étapes

```
┌─────────────┐
│  1. CHECK   │  Vérifier la propriété du fichier
└──────┬──────┘
       ↓
┌─────────────┐
│  2. ANNOUNCE│  Annoncer l'intention de modification
└──────┬──────┘
       ↓
┌─────────────┐
│  3. PERMIT  │  Obtenir la permission (si shared)
└──────┬──────┘
       ↓
┌─────────────┐
│  4. MODIFY  │  Modifier avec pattern sécurisé
└─────────────┘
```

### Étape 1: CHECK

L'IA vérifie la propriété du fichier:

```typescript
// Prompt pour l'IA
function checkOwnership(filePath: string): 'allowed' | 'forbidden' | 'permission-required' {
  // 1. Lire .ownership
  // 2. Trouver le propriétaire
  // 3. Retourner le résultat
}
```

### Étape 2: ANNOUNCE

L'IA annonce son intention de modification:

```typescript
// Prompt pour l'IA
/**
 * Tu vas modifier le fichier: src/domains/shared/auth.service.ts
 * 
 * ANNONCE:
 * - Fichier: src/domains/shared/auth.service.ts
 * - Propriétaire: shared
 * - Modification: Ajouter une nouvelle méthode refreshToken()
 * - Raison: Implémentation du refresh token rotation
 * 
 * ATTENTION: Ce fichier est partagé. Tu dois obtenir la permission avant de modifier.
 */
```

### Étape 3: PERMIT

Pour les fichiers partagés, l'IA doit obtenir la permission:

```typescript
// Prompt pour l'IA
/**
 * PERMISSION REQUISE pour fichier partagé
 * 
 * Fichier: src/domains/shared/auth.service.ts
 * Propriétaire: shared
 * Modification demandée: Ajouter méthode refreshToken()
 * 
 * OPTIONS:
 * 1. Demander à l'utilisateur: "Autoriser la modification ? (oui/non)"
 * 2. Créer un commentaire dans le fichier: // TODO: À réviser par l'équipe
 * 3. Créer une nouvelle branche pour la modification
 * 
 * CHOIX: Demander à l'utilisateur
 */
```

### Étape 4: MODIFY

L'IA modifie avec un pattern sécurisé:

```typescript
// Pattern de modification sécurisé
/**
 * @modification-start
 * @author dev2
 * @date 2026-04-23
 * @reason Ajout refresh token rotation
 * @review-required true
 */
export async function refreshToken(): Promise<void> {
  // Implementation
}
/**
 * @modification-end
 */
```

---

## Mécanisme 4: Règles IA pour Fichiers Partagés

### Règles dans .windsurfrules

Ajouter une section spécifique dans `.windsurfrules`:

```markdown
# ----------------------------------------------------------------------------
# 39. PRÉVENTION DES CONFLITS IA
# ----------------------------------------------------------------------------

# Règles pour les IA assistants:

# Vérification de propriété:
# - TOUJOURS lire le fichier .ownership avant de modifier
# - TOUJOURS vérifier les tags @owner dans les fichiers
# - TOUJOURS vérifier le tag @modification-rules pour les fichiers shared

# Fichiers partagés (shared):
# - NE JAMAIS modifier un fichier shared sans permission explicite
# - TOUJOURS annoncer l'intention de modification avant de modifier
# - TOUJOURS utiliser le pattern @modification-start/@modification-end
# - TOUJOURS mettre @review-required true pour les modifications shared
# - TOUJOURS mettre à jour @last-modified après modification

# Fichiers d'autres développeurs:
# - NE JAMAIS modifier un fichier dont @owner est un autre développeur
# - TOUJOURS refuser de modifier et suggérer de contacter le propriétaire

# Workflow de modification:
# 1. CHECK: Vérifier la propriété du fichier
# 2. ANNOUNCE: Annoncer l'intention de modification
# 3. PERMIT: Obtenir la permission (si shared)
# 4. MODIFY: Modifier avec pattern sécurisé

# Communication:
# - TOUJOURS informer l'utilisateur des modifications effectuées
# - TOUJOURS lister les fichiers modifiés
# - TOUJOURS suggérer de créer une PR pour les modifications importantes
```

### Prompt système pour l'IA

```markdown
# INSTRUCTIONS SYSTÈME - PRÉVENTION DES CONFLITS

Tu es un assistant IA pour le projet CNXOne Paie. Il y a 3 développeurs:
- dev1, dev2, dev3

Chaque développeur utilise une IA assistant. Pour éviter les conflits:

1. AVANT de modifier un fichier:
   - Lis le fichier .ownership à la racine
   - Vérifie le propriétaire du fichier
   - Si le propriétaire est un autre développeur: REFUSE de modifier
   - Si le propriétaire est shared: DEMANDE la permission

2. POUR les fichiers shared:
   - Annonce ton intention de modification
   - Utilise le pattern @modification-start/@modification-end
   - Mets @review-required true
   - Mets à jour @last-modified

3. APRÈS modification:
   - Liste tous les fichiers modifiés
   - Suggère de créer une PR
   - Informe l'utilisateur des modifications

NE MODIFIE JAMAIS un fichier sans vérifier la propriété.
```

---

## Mécanisme 5: Communication Entre IA

### Fichier .ai-communication

Créer un fichier `.ai-communication` pour suivre les modifications des IA.

```yaml
# .ai-communication - Journal des modifications IA
# Format: date | développeur | fichier | action | statut

2026-04-23T10:30:00 | dev1 | src/domains/dch/employees/components/EmployeeCard.tsx | create | completed
2026-04-23T11:15:00 | dev2 | src/domains/paie/cycles/components/CycleSelector.tsx | modify | completed
2026-04-23T14:20:00 | dev3 | src/domains/employee/profile/components/ProfileEditForm.tsx | create | pending-review
2026-04-23T15:45:00 | dev2 | src/domains/shared/auth/services/auth.service.ts | modify | permission-granted
```

### Règle pour les IA

**L'IA DOIT:**

1. Lire `.ai-communication` avant de modifier
2. Vérifier si le fichier a été modifié récemment par une autre IA
3. Si oui, demander la permission avant de modifier
4. Après modification, ajouter une entrée dans `.ai-communication`

---

## Mécanisme 6: Git Branches et PR

### Stratégie de Branches

```
main (production)
  └── develop (intégration)
        ├── feature/dch-employee-management (dev1)
        ├── feature/paie-cycles (dev2)
        └── feature/employee-portal (dev3)
```

### Règles Git pour les IA

**L'IA DOIT:**

1. **TOUJOURS travailler sur une branche feature**
   - Nom de branche: `feature/nom-de-la-tâche`
   - Exemple: `feature/dch-employee-form`

2. **NE JAMAIS modifier directement main ou develop**
   - Toujours créer une branche feature
   - Toujours merger via PR

3. **TOUJOURS créer une PR pour les modifications importantes**
   - PR doit inclure une description
   - PR doit lister les fichiers modifiés
   - PR doit demander le review

4. **TOUJOURS résoudre les conflits avant de merger**
   - Si conflit, demander à l'utilisateur
   - Ne jamais forcer le merge

### Prompt pour l'IA

```markdown
# INSTRUCTIONS GIT

Pour toute modification de code:

1. Créer une branche feature:
   git checkout -b feature/nom-de-la-tâche

2. Faire les modifications sur cette branche

3. Commit avec message descriptif:
   git commit -m "feat: description de la modification"

4. Pousser la branche:
   git push origin feature/nom-de-la-tâche

5. Créer une PR:
   - Description: Expliquer la modification
   - Fichiers modifiés: Lister tous les fichiers
   - Reviewers: Assigner les reviewers appropriés

NE MODIFIE JAMAIS main ou develop directement.
```

---

## Mécanisme 7: Fichiers de Configuration IA

### Fichier .ai-config par développeur

Chaque développeur a son propre fichier de configuration IA:

```yaml
# .ai-config.dev1 - Configuration IA pour dev1
developer: dev1
domains:
  - dch
  - employees
  - leave
  - recruitment
  - training
  - performance

shared-domains:
  - auth
  - organizations
  - notifications

allowed-modifications:
  - src/domains/dch/**
  - src/app/(admin)/admin/dch/**
  - tests/unit/domains/dch/**

forbidden-modifications:
  - src/domains/paie/**
  - src/domains/employee/**
  - src/app/(admin)/admin/paie/**
  - src/app/(employee)/**

shared-modifications:
  - src/domains/shared/**
  - src/components/ui/**
  - src/components/layouts/**
  - src/services/api/**
  - src/contracts/**
  - src/constants/**
  - src/config/**

shared-modification-rules:
  - announce-before-modify: true
  - require-permission: true
  - use-modification-pattern: true
  - review-required: true
```

### Règle pour les IA

**L'IA DOIT:**

1. Lire le fichier `.ai-config.{developer}` au démarrage
2. Ne modifier que les fichiers dans `allowed-modifications`
3. Ne JAMAIS modifier les fichiers dans `forbidden-modifications`
4. Pour les fichiers dans `shared-modifications`, suivre les règles

---

## Scénarios d'Utilisation

### Scénario 1: dev1 modifie son propre fichier

```
dev1: "Ajoute un champ 'email' au formulaire employé"

IA (dev1):
1. CHECK: Lit .ownership → src/domains/dch/employees/ est owned by dev1 ✓
2. ANNOUNCE: Non requis (fichier owned by dev1)
3. PERMIT: Non requis (fichier owned by dev1)
4. MODIFY: Modifie le fichier avec pattern @modification-start
5. LOG: Ajoute entrée dans .ai-communication
```

### Scénario 2: dev2 essaie de modifier un fichier de dev1

```
dev2: "Modifie le formulaire employé"

IA (dev2):
1. CHECK: Lit .ownership → src/domains/dch/employees/ est owned by dev1 ✗
2. REFUSE: "Ce fichier appartient à dev1. Je ne peux pas le modifier."
3. SUGGESTION: "Contacte dev1 pour demander la modification."
```

### Scénario 3: dev1 modifie un fichier partagé

```
dev1: "Ajoute une méthode au service auth"

IA (dev1):
1. CHECK: Lit .ownership → src/domains/shared/auth/ est shared
2. ANNOUNCE: "Je vais modifier src/domains/shared/auth/services/auth.service.ts"
3. PERMIT: "Autoriser la modification ? (oui/non)"
4. MODIFY: Modifie avec pattern @modification-start, @review-required true
5. LOG: Ajoute entrée dans .ai-communication
6. SUGGESTION: "Créer une PR pour cette modification partagée"
```

### Scénario 4: Conflit Git

```
dev1 et dev2 modifient le même fichier partagé

IA (dev1):
1. Modifie src/domains/shared/auth/services/auth.service.ts
2. Commit et push sur feature/dch-auth-update
3. Crée une PR

IA (dev2):
1. Essaie de modifier src/domains/shared/auth/services/auth.service.ts
2. CHECK: Lit .ai-communication → Fichier modifié par dev1 à 10:30
3. ANNONCE: "Ce fichier a été modifié par dev1 récemment"
4. PERMIT: "Voulez-vous quand même modifier ? (oui/non)"
5. Si oui: Crée une nouvelle branche et PR
6. Résolution du conflit lors du merge des PR
```

---

## Résumé des Règles pour les IA

### Règles OBLIGATOIRES

1. **TOUJOURS vérifier la propriété avant de modifier**
   - Lire `.ownership`
   - Vérifier les tags `@owner`

2. **NE JAMAIS modifier un fichier d'un autre développeur**
   - Refuser la modification
   - Suggérer de contacter le propriétaire

3. **TOUJOURS demander la permission pour les fichiers partagés**
   - Annoncer l'intention
   - Obtenir la permission explicite

4. **TOUJOURS utiliser le pattern de modification sécurisé**
   - `@modification-start` / `@modification-end`
   - `@review-required true` pour shared

5. **TOUJOURS travailler sur une branche feature**
   - Ne jamais modifier main ou develop directement
   - Toujours créer une PR

6. **TOUJOURS logger les modifications**
   - Ajouter entrée dans `.ai-communication`
   - Mettre à jour `@last-modified`

7. **TOUJOURS informer l'utilisateur**
   - Lister les fichiers modifiés
   - Suggérer de créer une PR

---

## Implémentation

### Étape 1: Créer les fichiers de configuration

```bash
# Créer .ownership
touch .ownership

# Créer .ai-communication
touch .ai-communication

# Créer .ai-config pour chaque développeur
touch .ai-config.dev1
touch .ai-config.dev2
touch .ai-config.dev3
```

### Étape 2: Ajouter les règles dans .windsurfrules

Ajouter la section "39. PRÉVENTION DES CONFLITS IA" dans `.windsurfrules`.

### Étape 3: Configurer les IA

Chaque développeur configure son IA avec:
- Son fichier `.ai-config.{developer}`
- Le prompt système de prévention des conflits
- Les règles de .windsurfrules

### Étape 4: Tester le workflow

Tester les scénarios:
- Modification de fichier owned
- Modification de fichier d'un autre développeur
- Modification de fichier partagé
- Conflit Git

---

**Document généré**: Avril 2026  
**Projet**: CNXOne Paie - SEEG  
**Version**: 1.0
