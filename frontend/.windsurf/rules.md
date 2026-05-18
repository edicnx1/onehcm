# Windsurf Rules - CNXOne Paie

## Fichiers de Référence Obligatoires

L'IA Windsurf DOIT toujours lire ces fichiers avant toute action:
1. .windsurfrules (ce fichier)
2. .ownership (propriété des fichiers)
3. .ai-config.{developer} (configuration individuelle)
4. .ai-communication (journal des modifications)

## Structure du Projet

- Domain-Driven Design (DDD)
- Design System à deux couches
- Next.js App Router
- TypeScript strict

## Règles de Codage

- Toujours importer depuis le Design System, jamais Shadcn/UI directement
- Respecter la structure DDD pour les composants métier
- Utiliser les path aliases (@/components, @/domains, etc.)
- Respecter les conventions de nommage
