# Architecture - CNXOne Paie

## Vue d'ensemble

CNXOne Paie utilise une architecture Domain-Driven Design (DDD) avec Next.js 14.

## Structure

- **Frontend:** Next.js 14 (App Router)
- **Backend:** .NET C# API
- **Database:** SQL Server
- **Hosting:** Azure App Service

## Domaines

- **DCH:** Capital Humain (employés, congés, recrutement, formations, évaluations)
- **PAIE:** Paie (cycles, EVA, bulletins, workflow, signatures, virements)
- **EMPLOYEE:** Espace Employé (profil, congés, bulletins, formations, évaluations, documents)
- **SHARED:** Partagé (auth, employees, organizations, notifications)
