# CNXOne Paie - Design System Frontend

**Date**: Avril 2026  
**Projet**: CNXOne Paie - SEEG  
**Équipe**: 3 développeurs frontend  
**Contexte**: Intégration des maquettes designers en code

---

## Table des Matières

1. [Structure du Design System](#structure-du-design-system)
2. [Fichiers de Tokens Design](#fichiers-de-tokens-design)
3. [Dossiers d'Assets](#dossiers-dassets)
4. [Composants UI du Design System](#composants-ui-du-design-system)
5. [Documentation du Design System](#documentation-du-design-system)
6. [Intégration Maquettes Designers](#intégration-maquettes-designers)
7. [Outils Design-to-Code](#outils-design-to-code)
8. [Fichiers de Configuration Design](#fichiers-de-configuration-design)
9. [Workflow Design → Code](#workflow-design--code)
10. [Meilleures Pratiques](#meilleures-pratiques)

---

## Structure du Design System

### Arborescence Complète

```
cnxone-frontend/
├── src/
│   ├── design-system/              # Design System complet
│   │   ├── tokens/                 # Design Tokens
│   │   │   ├── colors.ts           # Couleurs
│   │   │   ├── typography.ts       # Typographie
│   │   │   ├── spacing.ts          # Espacement
│   │   │   ├── borders.ts          # Bordures
│   │   │   ├── shadows.ts          # Ombres
│   │   │   ├── radii.ts            # Rayons
│   │   │   ├── transitions.ts      # Transitions
│   │   │   ├── z-index.ts          # Z-index
│   │   │   └── breakpoints.ts      # Breakpoints
│   │   ├── themes/                 # Thèmes
│   │   │   ├── light.ts            # Thème clair
│   │   │   ├── dark.ts             # Thème sombre
│   │   │   └── index.ts            # Export thèmes
│   │   ├── patterns/               # Patterns de design
│   │   │   ├── buttons/            # Patterns boutons
│   │   │   ├── forms/              # Patterns formulaires
│   │   │   ├── cards/              # Patterns cartes
│   │   │   ├── navigation/         # Patterns navigation
│   │   │   └── feedback/           # Patterns feedback
│   │   ├── components/             # Composants design system
│   │   │   ├── atoms/              # Composants atomiques
│   │   │   │   ├── Button/
│   │   │   │   ├── Input/
│   │   │   │   ├── Badge/
│   │   │   │   ├── Icon/
│   │   │   │   └── Avatar/
│   │   │   ├── molecules/          # Composants moléculaires
│   │   │   │   ├── Card/
│   │   │   │   ├── FormField/
│   │   │   │   ├── SearchBar/
│   │   │   │   └── Dropdown/
│   │   │   └── organisms/          # Composants organismes
│   │   │       ├── Header/
│   │   │       ├── Sidebar/
│   │   │       ├── Table/
│   │   │       └── Modal/
│   │   ├── templates/              # Templates de page
│   │   │   ├── DashboardTemplate/
│   │   │   ├── FormTemplate/
│   │   │   └── ListTemplate/
│   │   └── utils/                  # Utilitaires design
│   │       ├── cn.ts               # Classnames utility
│   │       ├── responsive.ts       # Utilitaires responsive
│   │       └── accessibility.ts    # Utilitaires accessibilité
│   ├── components/
│   │   └── ui/                     # Composants Shadcn/UI (basés sur design system)
│   │       ├── button.tsx
│   │       ├── card.tsx
│   │       ├── input.tsx
│   │       └── ...
│   ├── styles/                     # Styles globaux
│   │   ├── globals.css             # Styles globaux
│   │   ├── variables.css           # Variables CSS (tokens)
│   │   └── animations.css          # Animations
│   └── lib/
│       └── design-tokens.ts        # Export tokens TypeScript
├── public/
│   ├── assets/                     # Assets statiques
│   │   ├── images/                 # Images
│   │   │   ├── logo/
│   │   │   ├── illustrations/
│   │   │   └── backgrounds/
│   │   ├── icons/                  # Icônes
│   │   │   ├── custom/             # Icônes custom
│   │   │   └── lucide/             # Icônes Lucide
│   │   ├── fonts/                  # Polices
│   │   │   ├── inter/              # Police Inter
│   │   │   └── roboto/             # Police Roboto
│   │   └── documents/              # Documents
│   │       ├── contracts/
│   │       └── certificates/
│   └── design/                     # Fichiers design (référence)
│   ├── screenshots/              # Screenshots des maquettes pour IA
│   │   ├── pages/                # Screenshots des pages complètes
│   │   │   ├── login/
│   │   │   ├── dashboard/
│   │   │   ├── admin-dch/
│   │   │   ├── admin-paie/
│   │   │   └── employee/
│   │   ├── components/           # Screenshots des composants
│   │   │   ├── buttons/
│   │   │   ├── forms/
│   │   │   ├── cards/
│   │   │   └── tables/
│   │   └── states/               # Screenshots des états (hover, active, error)
│   │       ├── buttons/
│   │       ├── inputs/
│   │       └── modals/
│   ├── specifications/           # Spécifications design (PDF, docs)
│   │   ├── color-palette.pdf
│   │   ├── typography-guide.pdf
│   │   └── component-specs.pdf
│   └── assets/                   # Assets fournis par designers
│       ├── images/
│       ├── icons/
│       └── fonts/
├── design-docs/                    # Documentation design
│   ├── design-system-guide.md      # Guide design system
│   ├── component-library.md       # Bibliothèque composants
│   ├── color-palette.md            # Palette de couleurs
│   ├── typography-scale.md         # Échelle typographique
│   ├── spacing-system.md           # Système d'espacement
│   ├── icon-library.md             # Bibliothèque d'icônes
│   ├── animation-guidelines.md     # Guidelines animations
│   └── accessibility-guidelines.md # Guidelines accessibilité
└── tokens/                         # Tokens design (JSON pour outils)
    ├── colors.json
    ├── typography.json
    ├── spacing.json
    └── index.json
```

---

## Fichiers de Tokens Design

### 1. src/design-system/tokens/colors.ts

```typescript
/**
 * Design Tokens - Couleurs
 * Basé sur la palette de couleurs SEEG
 */

export const colors = {
  // Couleurs de marque (Brand Colors)
  brand: {
    primary: '#0066CC',      // Bleu SEEG principal
    primaryDark: '#004C99',  // Bleu SEEG foncé
    primaryLight: '#3385E0', // Bleu SEEG clair
    secondary: '#FF6B00',    // Orange SEEG
    secondaryDark: '#CC5500',
    secondaryLight: '#FF8533',
    accent: '#00C853',       // Vert accent
  },

  // Couleurs neutres (Neutral Colors)
  neutral: {
    50: '#FAFAFA',
    100: '#F5F5F5',
    200: '#E5E5E5',
    300: '#D4D4D4',
    400: '#A3A3A3',
    500: '#737373',
    600: '#525252',
    700: '#404040',
    800: '#262626',
    900: '#171717',
    950: '#0A0A0A',
  },

  // Couleurs sémantiques (Semantic Colors)
  semantic: {
    success: {
      50: '#F0FDF4',
      100: '#DCFCE7',
      500: '#22C55E',
      600: '#16A34A',
      900: '#14532D',
    },
    warning: {
      50: '#FFFBEB',
      100: '#FEF3C7',
      500: '#F59E0B',
      600: '#D97706',
      900: '#78350F',
    },
    error: {
      50: '#FEF2F2',
      100: '#FEE2E2',
      500: '#EF4444',
      600: '#DC2626',
      900: '#7F1D1D',
    },
    info: {
      50: '#EFF6FF',
      100: '#DBEAFE',
      500: '#3B82F6',
      600: '#2563EB',
      900: '#1E3A8A',
    },
  },

  // Couleurs de fond (Background Colors)
  background: {
    default: '#FFFFFF',
    paper: '#FFFFFF',
    surface: '#F5F5F5',
    overlay: 'rgba(0, 0, 0, 0.5)',
  },

  // Couleurs de texte (Text Colors)
  text: {
    primary: '#171717',
    secondary: '#525252',
    tertiary: '#737373',
    disabled: '#A3A3A3',
    inverse: '#FFFFFF',
  },

  // Couleurs de bordure (Border Colors)
  border: {
    default: '#E5E5E5',
    focus: '#0066CC',
    error: '#EF4444',
    success: '#22C55E',
  },
} as const;

export type Colors = typeof colors;
```

### 2. src/design-system/tokens/typography.ts

```typescript
/**
 * Design Tokens - Typographie
 * Police: Inter (primary), Roboto (secondary)
 */

export const typography = {
  // Familles de polices
  fontFamily: {
    primary: ['Inter', 'system-ui', 'sans-serif'],
    secondary: ['Roboto', 'system-ui', 'sans-serif'],
    mono: ['JetBrains Mono', 'monospace'],
  },

  // Tailles de police (Font Sizes)
  fontSize: {
    xs: '0.75rem',    // 12px
    sm: '0.875rem',   // 14px
    base: '1rem',     // 16px
    lg: '1.125rem',   // 18px
    xl: '1.25rem',    // 20px
    '2xl': '1.5rem',  // 24px
    '3xl': '1.875rem', // 30px
    '4xl': '2.25rem', // 36px
    '5xl': '3rem',    // 48px
  },

  // Poids de police (Font Weights)
  fontWeight: {
    light: 300,
    normal: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
  },

  // Hauteur de ligne (Line Heights)
  lineHeight: {
    none: 1,
    tight: 1.25,
    normal: 1.5,
    relaxed: 1.75,
    loose: 2,
  },

  // Espacement des lettres (Letter Spacing)
  letterSpacing: {
    tighter: '-0.05em',
    tight: '-0.025em',
    normal: '0',
    wide: '0.025em',
    wider: '0.05em',
    widest: '0.1em',
  },
} as const;

export type Typography = typeof typography;
```

### 3. src/design-system/tokens/spacing.ts

```typescript
/**
 * Design Tokens - Espacement
 * Système d'espacement basé sur 4px
 */

export const spacing = {
  0: '0',
  1: '0.25rem',   // 4px
  2: '0.5rem',    // 8px
  3: '0.75rem',   // 12px
  4: '1rem',      // 16px
  5: '1.25rem',   // 20px
  6: '1.5rem',    // 24px
  8: '2rem',      // 32px
  10: '2.5rem',   // 40px
  12: '3rem',     // 48px
  16: '4rem',     // 64px
  20: '5rem',     // 80px
  24: '6rem',     // 96px
  32: '8rem',     // 128px
  40: '10rem',    // 160px
  48: '12rem',    // 192px
  56: '14rem',    // 224px
  64: '16rem',    // 256px
} as const;

export type Spacing = typeof spacing;
```

### 4. src/design-system/tokens/borders.ts

```typescript
/**
 * Design Tokens - Bordures
 */

export const borders = {
  // Largeur de bordure
  width: {
    0: '0',
    1: '1px',
    2: '2px',
    4: '4px',
    8: '8px',
  },

  // Style de bordure
  style: {
    solid: 'solid',
    dashed: 'dashed',
    dotted: 'dotted',
    double: 'double',
  },

  // Rayon de bordure (Border Radius)
  radius: {
    none: '0',
    sm: '0.125rem',   // 2px
    base: '0.25rem',  // 4px
    md: '0.375rem',   // 6px
    lg: '0.5rem',     // 8px
    xl: '0.75rem',    // 12px
    '2xl': '1rem',    // 16px
    '3xl': '1.5rem',  // 24px
    full: '9999px',
  },
} as const;

export type Borders = typeof borders;
```

### 5. src/design-system/tokens/shadows.ts

```typescript
/**
 * Design Tokens - Ombres
 */

export const shadows = {
  none: 'none',
  sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
  base: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
  md: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
  lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
  xl: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
  '2xl': '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
  inner: 'inset 0 2px 4px 0 rgba(0, 0, 0, 0.06)',
} as const;

export type Shadows = typeof shadows;
```

### 6. src/design-system/tokens/breakpoints.ts

```typescript
/**
 * Design Tokens - Breakpoints
 * Points de rupture responsive
 */

export const breakpoints = {
  sm: '640px',   // Mobile large
  md: '768px',   // Tablet
  lg: '1024px',  // Desktop
  xl: '1280px',  // Desktop large
  '2xl': '1536px', // Desktop extra large
} as const;

export type Breakpoints = typeof breakpoints;
```

### 7. src/design-system/tokens/z-index.ts

```typescript
/**
 * Design Tokens - Z-Index
 * Couches d'empilement
 */

export const zIndex = {
  dropdown: 1000,
  sticky: 1020,
  fixed: 1030,
  modalBackdrop: 1040,
  modal: 1050,
  popover: 1060,
  tooltip: 1070,
  notification: 1080,
} as const;

export type ZIndex = typeof zIndex;
```

---

## Dossiers d'Assets

### 1. public/assets/images/

```
public/assets/images/
├── logo/
│   ├── logo-seeg.svg          # Logo principal SVG
│   ├── logo-seeg.png          # Logo principal PNG
│   ├── logo-seeg-white.svg    # Logo blanc
│   └── favicon.ico            # Favicon
├── illustrations/
│   ├── dashboard-illustration.svg
│   ├── empty-state.svg
│   └── error-illustration.svg
├── backgrounds/
│   ├── hero-bg.jpg
│   ├── pattern-bg.svg
│   └── gradient-bg.svg
└── avatars/
    ├── default-avatar.svg
    └── placeholder-avatar.png
```

### 2. public/assets/icons/

```
public/assets/icons/
├── custom/                     # Icônes custom SEEG
│   ├── seeg-icon.svg
│   ├── payroll-icon.svg
│   └── hr-icon.svg
└── lucide/                     # Icônes Lucide (générées)
    ├── user.svg
    ├── settings.svg
    └── ...
```

### 3. public/assets/fonts/

```
public/assets/fonts/
├── inter/
│   ├── inter-regular.woff2
│   ├── inter-medium.woff2
│   ├── inter-semibold.woff2
│   └── inter-bold.woff2
└── roboto/
    ├── roboto-regular.woff2
    ├── roboto-medium.woff2
    └── roboto-bold.woff2
```

---

## Composants UI du Design System

### Structure Atom Design

```
src/design-system/components/
├── atoms/                      # Composants atomiques (indivisibles)
│   ├── Button/
│   │   ├── Button.tsx
│   │   ├── Button.test.tsx
│   │   ├── Button.stories.tsx
│   │   └── index.ts
│   ├── Input/
│   ├── Badge/
│   ├── Icon/
│   ├── Avatar/
│   ├── Chip/
│   └── Divider/
├── molecules/                  # Composants moléculaires (groupes d'atomes)
│   ├── Card/
│   │   ├── Card.tsx
│   │   ├── CardHeader.tsx
│   │   ├── CardBody.tsx
│   │   ├── CardFooter.tsx
│   │   └── index.ts
│   ├── FormField/
│   ├── SearchBar/
│   ├── Dropdown/
│   ├── Breadcrumb/
│   └── Pagination/
└── organisms/                  # Composants organismes (sections complexes)
    ├── Header/
    │   ├── Header.tsx
    │   ├── HeaderLogo.tsx
    │   ├── HeaderNavigation.tsx
    │   ├── HeaderUserMenu.tsx
    │   └── index.ts
    ├── Sidebar/
    ├── Table/
    ├── Modal/
    └── Form/
```

### Exemple: Composant Button (Atom)

```typescript
/**
 * @file Button.tsx
 * @design-system Atom
 * @variant primary, secondary, outline, ghost
 * @size sm, md, lg
 */

import React from 'react';
import { cn } from '../../utils/cn';
import { colors } from '../../tokens/colors';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  className,
  children,
  disabled,
  ...props
}) => {
  const baseStyles = 'inline-flex items-center justify-center rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50';

  const variants = {
    primary: 'bg-brand-primary text-white hover:bg-brand-primaryDark focus-visible:ring-brand-primary',
    secondary: 'bg-brand-secondary text-white hover:bg-brand-secondaryDark focus-visible:ring-brand-secondary',
    outline: 'border-2 border-brand-primary text-brand-primary hover:bg-brand-primary hover:text-white focus-visible:ring-brand-primary',
    ghost: 'text-neutral-600 hover:bg-neutral-100 focus-visible:ring-neutral-400',
    danger: 'bg-semantic-error-500 text-white hover:bg-semantic-error-600 focus-visible:ring-semantic-error-500',
  };

  const sizes = {
    sm: 'h-9 px-3 text-sm',
    md: 'h-10 px-4 text-base',
    lg: 'h-11 px-6 text-lg',
  };

  return (
    <button
      className={cn(baseStyles, variants[variant], sizes[size], className)}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading && <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
      {children}
    </button>
  );
};
```

---

## Documentation du Design System

### 1. design-docs/design-system-guide.md

```markdown
# Design System Guide - CNXOne Paie

## Introduction

Ce guide documente le design system de CNXOne Paie, basé sur les maquettes fournies par l'équipe design.

## Principes

1. **Cohérence**: Tous les composants suivent les mêmes tokens
2. **Accessibilité**: WCAG 2.1 AA compliant
3. **Responsive**: Mobile-first approach
4. **Performance**: Optimisé pour la performance
5. **Scalability**: Facile à étendre

## Tokens

### Couleurs

Voir [color-palette.md](./color-palette.md)

### Typographie

Voir [typography-scale.md](./typography-scale.md)

### Espacement

Voir [spacing-system.md](./spacing-system.md)

## Composants

### Atomes

- Button
- Input
- Badge
- Icon
- Avatar

### Molécules

- Card
- FormField
- SearchBar
- Dropdown

### Organismes

- Header
- Sidebar
- Table
- Modal

Voir [component-library.md](./component-library.md) pour les détails.
```

### 2. design-docs/color-palette.md

```markdown
# Color Palette - CNXOne Paie

## Brand Colors

### Primary (Bleu SEEG)

- Primary: #0066CC
- Primary Dark: #004C99
- Primary Light: #3385E0

Usage: Actions principales, navigation, éléments interactifs

### Secondary (Orange SEEG)

- Secondary: #FF6B00
- Secondary Dark: #CC5500
- Secondary Light: #FF8533

Usage: Actions secondaires, alertes, éléments d'accent

## Neutral Colors

Grayscale pour le texte et les éléments neutres.

## Semantic Colors

### Success (Vert)

Usage: États de succès, validations

### Warning (Orange)

Usage: Avertissements, alertes

### Error (Rouge)

Usage: Erreurs, validations échouées

### Info (Bleu)

Usage: Informations, notifications

## Usage Guidelines

- TOUJOURS utiliser les tokens, pas les valeurs hexadécimales hardcodées
- TOUJOURS respecter le contraste WCAG AA (4.5:1 minimum)
- TOUJOURS tester en mode sombre
```

### 3. design-docs/component-library.md

```markdown
# Component Library - CNXOne Paie

## Button

### Variants

- primary
- secondary
- outline
- ghost
- danger

### Sizes

- sm (small)
- md (medium)
- lg (large)

### States

- default
- hover
- focus
- active
- disabled
- loading

### Usage

```tsx
<Button variant="primary" size="md">
  Click me
</Button>
```

## Input

### Types

- text
- email
- password
- number
- date

### States

- default
- focus
- error
- disabled

### Usage

```tsx
<Input type="email" placeholder="Email" />
```

## Card

### Variants

- default
- elevated
- outlined

### Parts

- CardHeader
- CardBody
- CardFooter

### Usage

```tsx
<Card>
  <CardHeader>Title</CardHeader>
  <CardBody>Content</CardBody>
  <CardFooter>Actions</CardFooter>
</Card>
```
```

---

## Intégration Maquettes Designers

### Approche: Screenshots/Images pour IA

**Note:** Nous n'utilisons PAS d'intégration directe avec Figma, Sketch, Adobe XD ou Zeplin dans l'éditeur. À la place, les designers fournissent des screenshots/images que l'IA utilise pour réaliser le travail.

### 1. Organisation des Screenshots

```
public/design/screenshots/
├── pages/                    # Screenshots des pages complètes
│   ├── login/
│   │   ├── login-page.png
│   │   ├── login-error.png
│   │   └── login-success.png
│   ├── dashboard/
│   │   ├── dashboard-admin.png
│   │   └── dashboard-employee.png
│   ├── admin-dch/
│   │   ├── employees-list.png
│   │   ├── employee-detail.png
│   │   ├── employee-form.png
│   │   ├── congés-list.png
│   │   └── recrutement.png
│   ├── admin-paie/
│   │   ├── cycles-list.png
│   │   ├── eva-form.png
│   │   ├── bulletins-list.png
│   │   ├── workflow-steps.png
│   │   └── signatures.png
│   └── employee/
│       ├── profile.png
│       ├── mes-congés.png
│       ├── mes-bulletins.png
│       └── mes-formations.png
├── components/               # Screenshots des composants individuels
│   ├── buttons/
│   │   ├── button-primary.png
│   │   ├── button-secondary.png
│   │   ├── button-outline.png
│   │   ├── button-hover.png
│   │   └── button-disabled.png
│   ├── forms/
│   │   ├── input-default.png
│   │   ├── input-focus.png
│   │   ├── input-error.png
│   │   ├── select.png
│   │   └── checkbox.png
│   ├── cards/
│   │   ├── card-default.png
│   │   ├── card-elevated.png
│   │   └── card-outlined.png
│   ├── tables/
│   │   ├── table-default.png
│   │   ├── table-striped.png
│   │   └── table-hover.png
│   └── modals/
│       ├── modal-default.png
│       └── modal-confirm.png
└── states/                   # Screenshots des états interactifs
    ├── hover/
    ├── active/
    ├── focus/
    ├── error/
    └── disabled/
```

### 2. Spécifications Design (PDF/Docs)

Les designers fournissent des documents de spécification:

```
public/design/specifications/
├── color-palette.pdf          # Palette de couleurs avec codes hex
├── typography-guide.pdf      # Guide typographique (tailles, poids)
├── spacing-system.pdf        # Système d'espacement
├── component-specs.pdf       # Spécifications détaillées composants
└── interaction-guide.pdf     # Guidelines d'interaction
```

### 3. Assets Fournnis par Designers

```
public/design/assets/
├── images/                   # Images optimisées fournies
│   ├── hero-bg.jpg
│   ├── illustrations/
│   └── backgrounds/
├── icons/                    # Icônes custom (SVG, PNG)
│   ├── brand-icons/
│   └── custom-icons/
└── fonts/                    # Fichiers de polices
    ├── inter/
    └── roboto/
```

### 4. Workflow avec IA

**Étape 1: Designers créent les maquettes**
- Dans Figma/Sketch/Adobe XD
- Créent tous les états (default, hover, active, error, disabled)

**Étape 2: Export des screenshots**
- Designers exportent les screenshots en PNG/JPG
- Organisent dans `public/design/screenshots/`
- Fournissent les spécifications PDF

**Étape 3: IA analyse les screenshots**
- Développeur fournit le screenshot à l'IA
- IA analyse le design visuel
- IA extrait les couleurs, typographie, espacement
- IA génère le code correspondant

**Étape 4: Implémentation**
- IA implémente le composant/page
- Développeur review le code
- Ajustements si nécessaire

### 5. Prompt pour l'IA avec Screenshot

```markdown
# Prompt pour implémenter un composant à partir d'un screenshot

Tu vas implémenter un composant à partir du screenshot fourni.

## Instructions

1. ANALYSE le screenshot fourni
2. EXTRAIT les informations suivantes:
   - Couleurs (codes hex)
   - Typographie (famille, taille, poids)
   - Espacement (margins, paddings)
   - Bordures (radius, width, color)
   - Ombres
   - Layout (flex, grid)
3. IMPLÉMENTE le composant en suivant:
   - Les tokens du design system (src/design-system/tokens/)
   - Les composants Shadcn/UI existants
   - Les conventions de .windsurfrules
4. UTILISE les couleurs/typographie des tokens si elles correspondent
5. CRÉE de nouveaux tokens si nécessaire (après validation)

## Screenshot
[Insérer le screenshot ici]

## Contexte
- Page: [nom de la page]
- Composant: [nom du composant]
- Variant: [primary/secondary/etc]

## Règles
- TOUJOURS utiliser TypeScript strict
- TOUJOURS typer les props
- TOUJOURS respecter l'accessibilité (aria-labels)
- TOUJOURS utiliser les composants Shadcn/UI quand possible
```

### 6. Extraction des Tokens depuis Screenshots

**Script d'analyse de screenshot (optionnel):**

```typescript
// scripts/analyze-screenshot.ts
/**
 * Analyse un screenshot pour extraire les tokens design
 * Utilise une librairie de vision par ordinateur (ex: color-thief)
 */

import ColorThief from 'color-thief';

export function extractColorsFromScreenshot(imagePath: string) {
  // Extraire la palette de couleurs dominantes
  const colorThief = new ColorThief();
  const palette = colorThief.getPalette(imagePath, 10);
  
  return palette;
}

export function analyzeTypography(screenshot: Image) {
  // Analyse de la typographie via OCR (ex: Tesseract.js)
  // Extrait: famille, taille, poids, espacement
}

export function analyzeSpacing(screenshot: Image) {
  // Analyse de l'espacement via détection de contours
  // Extrait: margins, paddings, gaps
}
```

### 7. Documentation des Screenshots

**Fichier de référence:**

```markdown
# Screenshots Reference

## Login Page

- Screenshot: `public/design/screenshots/pages/login/login-page.png`
- Date: 2026-04-23
- Designer: [Nom]
- Notes: Page de connexion avec formulaire email/password

## Dashboard Admin DCH

- Screenshot: `public/design/screenshots/pages/admin-dch/employees-list.png`
- Date: 2026-04-23
- Designer: [Nom]
- Notes: Liste des employés avec filtres et actions

## Button Component

- Screenshot: `public/design/screenshots/components/buttons/button-primary.png`
- Variant: Primary
- States: default, hover, active, disabled
- Notes: Bouton principal avec fond bleu SEEG
```

---

## Outils Design-to-Code

### 1. Screenshot-to-Code avec IA

**Outils:**
- IA assistants (Windsurf, Cursor AI, etc.)
- Vision par ordinateur pour analyse d'images
- Extraction automatique de tokens depuis screenshots

**Workflow:**
1. Designers créent les composants dans Figma/Sketch/Adobe XD
2. Export des screenshots en PNG/JPG
3. Organisation dans `public/design/screenshots/`
4. IA analyse les screenshots
5. IA génère le code correspondant

**Avantages:**
- Pas besoin d'intégration complexe avec Figma
- Fonctionne avec n'importe quel outil de design
- IA peut comprendre le contexte et générer du code adapté
- Flexibilité totale pour les designers

### 2. Storybook

**Installation:**
```bash
npx storybook@latest init
```

**Configuration:**
```typescript
// .storybook/main.ts
import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  stories: ['../src/design-system/components/**/*.stories.@(js|jsx|ts|tsx)'],
  addons: [
    '@storybook/addon-links',
    '@storybook/addon-essentials',
    '@storybook/addon-interactions',
    '@storybook/addon-themes',
  ],
  framework: {
    name: '@storybook/react-vite',
    options: {},
  },
};

export default config;
```

**Story Example:**
```typescript
// src/design-system/components/atoms/Button/Button.stories.tsx
import type { Meta, StoryObj } from '@storybook/react';
import { Button } from './Button';

const meta: Meta<typeof Button> = {
  title: 'Design System/Atoms/Button',
  component: Button,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof Button>;

export const Primary: Story = {
  args: {
    variant: 'primary',
    children: 'Primary Button',
  },
};

export const Secondary: Story = {
  args: {
    variant: 'secondary',
    children: 'Secondary Button',
  },
};
```

### 3. Chromatic

**Pour le test visuel automatisé:**
```bash
npx chromatic --project-token=<token>
```

---

## Fichiers de Configuration Design

### 1. tailwind.config.ts (Mise à jour avec tokens)

```typescript
import type { Config } from 'tailwindcss';
import { colors } from './src/design-system/tokens/colors';
import { typography } from './src/design-system/tokens/typography';
import { spacing } from './src/design-system/tokens/spacing';
import { borders } from './src/design-system/tokens/borders';
import { shadows } from './src/design-system/tokens/shadows';
import { breakpoints } from './src/design-system/tokens/breakpoints';

const config: Config = {
  content: [
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: colors.brand,
        neutral: colors.neutral,
        semantic: colors.semantic,
        background: colors.background,
        text: colors.text,
        border: colors.border,
      },
      fontFamily: typography.fontFamily,
      fontSize: typography.fontSize,
      fontWeight: typography.fontWeight,
      lineHeight: typography.lineHeight,
      letterSpacing: typography.letterSpacing,
      spacing: spacing,
      borderRadius: borders.radius,
      borderWidth: borders.width,
      boxShadow: shadows,
      screens: breakpoints,
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
    require('@tailwindcss/typography'),
  ],
};

export default config;
```

### 2. src/styles/variables.css

```css
/**
 * CSS Variables basées sur les design tokens
 * Utilisées pour le theming dynamique
 */

:root {
  /* Brand Colors */
  --color-brand-primary: #0066CC;
  --color-brand-primary-dark: #004C99;
  --color-brand-primary-light: #3385E0;
  --color-brand-secondary: #FF6B00;

  /* Neutral Colors */
  --color-neutral-50: #FAFAFA;
  --color-neutral-100: #F5F5F5;
  --color-neutral-900: #171717;

  /* Semantic Colors */
  --color-semantic-success: #22C55E;
  --color-semantic-warning: #F59E0B;
  --color-semantic-error: #EF4444;
  --color-semantic-info: #3B82F6;

  /* Spacing */
  --spacing-1: 0.25rem;
  --spacing-2: 0.5rem;
  --spacing-4: 1rem;

  /* Border Radius */
  --radius-sm: 0.125rem;
  --radius-md: 0.375rem;
  --radius-lg: 0.5rem;

  /* Shadows */
  --shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
  --shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
}

[data-theme='dark'] {
  --color-neutral-50: #0A0A0A;
  --color-neutral-100: #171717;
  --color-neutral-900: #FAFAFA;
}
```

---

## Workflow Design → Code

### Processus

```
┌─────────────────┐
│  Designers      │
│  (Figma/Sketch) │
└────────┬────────┘
         ↓
┌─────────────────┐
│  Export Tokens  │
│  (JSON/CSV)     │
└────────┬────────┘
         ↓
┌─────────────────┐
│  Conversion     │
│  (TS Tokens)    │
└────────┬────────┘
         ↓
┌─────────────────┐
│  Implémentation │
│  (Composants)   │
└────────┬────────┘
         ↓
┌─────────────────┐
│  Documentation  │
│  (Storybook)    │
└────────┬────────┘
         ↓
┌─────────────────┐
│  Review         │
│  (Designers)    │
└─────────────────┘
```

### Étapes Détaillées

1. **Designers créent les maquettes** dans Figma/Sketch
2. **Export des tokens** via Figma Tokens plugin
3. **Conversion en TypeScript** via script automatique
4. **Implémentation des composants** par les développeurs
5. **Documentation dans Storybook** pour review
6. **Review par les designers** pour validation
7. **Intégration dans l'application**

---

## Meilleures Pratiques

### 1. Utilisation des Tokens

**✅ BON:**
```tsx
<Button className="bg-brand-primary text-white">
  Click me
</Button>
```

**❌ MAUVAIS:**
```tsx
<Button className="bg-[#0066CC] text-white">
  Click me
</Button>
```

### 2. Accessibilité

**✅ BON:**
```tsx
<button aria-label="Fermer la modal">
  <XIcon />
</button>
```

**❌ MAUVAIS:**
```tsx
<button>
  <XIcon />
</button>
```

### 3. Responsive

**✅ BON:**
```tsx
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
  {/* Content */}
</div>
```

**❌ MAUVAIS:**
```tsx
<div className="grid grid-cols-3">
  {/* Content */}
</div>
```

### 4. Performance

**✅ BON:**
```tsx
// Utiliser des icônes SVG optimisées
import { UserIcon } from '@/components/icons/UserIcon';
```

**❌ MAUVAIS:**
```tsx
// Éviter les images lourdes pour les icônes
<img src="/icons/user.png" alt="User" />
```

### 5. Consistance

**✅ BON:**
```tsx
// Toujours utiliser les composants du design system
import { Button } from '@/design-system/components/atoms/Button';
```

**❌ MAUVAIS:**
```tsx
// Ne pas créer des boutons custom
<button className="custom-button-style">
  Click me
</button>
```

---

## Checklist Design System

Avant de commencer le développement:

- [ ] Tokens design définis (couleurs, typographie, espacement)
- [ ] Fichier `tailwind.config.ts` configuré avec tokens
- [ ] Fichier `src/styles/variables.css` créé
- [ ] Composants atoms créés (Button, Input, Badge, etc.)
- [ ] Composants molecules créés (Card, FormField, etc.)
- [ ] Composants organisms créés (Header, Sidebar, etc.)
- [ ] Storybook configuré
- [ ] Documentation design system créée
- [ ] Assets (images, icônes, polices) organisés
- [ ] Export Figma configuré
- [ ] Script de conversion tokens créé
- [ ] Tests visuels (Chromatic) configurés

---

**Document généré**: Avril 2026  
**Projet**: CNXOne Paie - SEEG  
**Version**: 1.0
