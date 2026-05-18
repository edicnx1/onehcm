# CNXOne Paie - Comparaison des Structures de Projet

**Date**: Avril 2026  
**Projet**: CNXOne Paie - SEEG  
**Équipe**: 3 développeurs frontend  
**Contexte**: Application entreprise avec 2 espaces (Admin + Employé) et 2 domaines (DCH + PAIE)

---

## Table des Matières

1. [Structure Actuelle](#structure-actuelle)
2. [Nouvelle Structure Optimisée](#nouvelle-structure-optimisée)
3. [Analyse des Différences](#analyse-des-différences)
4. [Plan de Migration](#plan-de-migration)

---

## Structure Actuelle

### Vue d'ensemble

La structure actuelle est organisée de manière plate avec une séparation minimale des domaines métier. Elle ne reflète pas la séparation Admin/Employé ni l'organisation DCH/PAIE.

```
cnxone-frontend/
├── .devcontainer/
├── .git/
├── .gitattributes
├── .gitignore
├── IMPLEMENTATION_SUMMARY.md
├── MVP_DOCUMENTATION.md
├── Question_AI.txt
├── README.md
├── package-lock.json
├── package.json
├── public/
│   ├── lock_24dp_E3E3E3_FILL0_wght400_GRAD0_opsz24.svg
│   └── logo-seeg.png
├── src/
│   ├── app/
│   │   ├── dashboard/
│   │   │   ├── calcul/
│   │   │   │   ├── detail/
│   │   │   │   │   └── page.tsx
│   │   │   │   └── page.tsx
│   │   │   ├── configuration/
│   │   │   │   ├── emplois/
│   │   │   │   │   ├── creer/
│   │   │   │   │   │   └── page.tsx
│   │   │   │   │   ├── fiche/
│   │   │   │   │   │   └── page.tsx
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── entreprises/
│   │   │   │   │   ├── creer/
│   │   │   │   │   │   └── page.tsx
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── referentiels/
│   │   │   │   │   └── page.tsx
│   │   │   │   └── rubriques/
│   │   │   │   │   └── page.tsx
│   │   │   ├── integration/
│   │   │   │   └── page.tsx
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx
│   │   │   ├── pre-bulletins/
│   │   │   │   └── page.tsx
│   │   │   ├── veille/
│   │   │   │   └── page.tsx
│   │   │   └── verification/
│   │   │   │   └── page.tsx
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   ├── login/
│   │   │   └── page.tsx
│   │   ├── mot-de-passe-oublie/
│   │   │   └── page.tsx
│   │   ├── not-found.tsx
│   │   ├── page.tsx
│   │   └── providers.tsx
│   ├── components/
│   │   ├── BulletinViewer.tsx
│   │   ├── EVADataGrid.tsx
│   │   ├── ElectronicSignatureWidget.tsx
│   │   ├── EmployeeCard.tsx
│   │   ├── EmployeeForm.tsx
│   │   ├── Header.tsx
│   │   ├── MainLayout.tsx
│   │   ├── PayrollAnalyticsWidget.tsx
│   │   ├── PayrollDashboard.tsx
│   │   ├── ProcessStepper.tsx
│   │   ├── Sidebar.tsx
│   │   ├── dashboard/
│   │   │   ├── DashboardHeader.tsx
│   │   │   └── DashboardSidebar.tsx
│   │   └── ui/
│   │       ├── avatar.tsx
│   │       ├── button.tsx
│   │       ├── card.tsx
│   │       ├── input.tsx
│   │       └── select.tsx
│   ├── hooks/
│   │   ├── useEmployees.ts
│   │   └── usePayrollProcess.ts
│   ├── lib/
│   │   ├── mockData.ts
│   │   └── utils.ts
│   ├── store/
│   │   ├── authStore.ts
│   │   ├── employeeStore.ts
│   │   ├── payrollStore.ts
│   │   └── uiStore.ts
│   └── types/
│       ├── employee.ts
│       └── payroll.ts
├── tailwind.config.ts
├── tsconfig.json
└── .windsurfrules
```

### Problèmes de la Structure Actuelle

1. **Pas de séparation Admin/Employé**: Tous les utilisateurs accèdent au même espace
2. **Pas de séparation DCH/PAIE**: Les domaines métier sont mélangés
3. **Structure plate dans dashboard**: Les sous-pages sont directement dans `dashboard/` sans organisation logique
4. **Composants mal organisés**: Tous les composants métier sont à la racine de `components/`
5. **Stores monolithiques**: `payrollStore.ts` contient plusieurs stores
6. **Pas de services API**: Aucun dossier pour les appels API futurs
7. **Pas de constants**: Valeurs hardcodées dans les composants
8. **Pas de tests**: Aucun dossier de tests
9. **Pas de configuration environnement**: Pas de `.env.example`
10. **Données mockées dans lib/**: `mockData.ts` mélangé avec utils

---

## Nouvelle Structure Optimisée

### Vue d'ensemble

La nouvelle structure utilise **Domain-Driven Design (DDD)** avec une séparation claire des espaces (Admin/Employé) et des domaines (DCH/PAIE).

```
cnxone-frontend/
├── .devcontainer/
├── .github/                          # GitHub Actions workflows
│   └── workflows/
│       ├── ci.yml
│       ├── cd.yml
│       ├── lint.yml
│       └── test.yml
├── .azure-pipelines/                 # Azure DevOps pipelines
│   ├── ci.yml
│   ├── cd.yml
│   └── templates/
├── .vscode/                          # Configuration VS Code partagée
│   ├── settings.json
│   ├── extensions.json
│   └── launch.json
├── .windsurf/                        # Configuration Windsurf
│   └── rules.md
├── public/
│   ├── assets/                       # Assets statiques
│   │   ├── images/
│   │   │   ├── logo/
│   │   │   │   ├── logo-seeg.svg
│   │   │   │   ├── logo-seeg.png
│   │   │   │   └── favicon.ico
│   │   │   ├── illustrations/
│   │   │   ├── backgrounds/
│   │   │   └── avatars/
│   │   ├── icons/
│   │   │   ├── custom/              # Icônes custom SEEG
│   │   │   └── lucide/              # Icônes Lucide
│   │   ├── fonts/
│   │   │   ├── inter/
│   │   │   └── roboto/
│   │   └── documents/
│   │       ├── contracts/
│   │       └── certificates/
│   └── design/                       # Fichiers design (référence pour IA)
│       ├── screenshots/              # Screenshots des maquettes pour IA
│       │   ├── pages/                # Screenshots des pages complètes
│       │   │   ├── login/
│       │   │   ├── dashboard/
│       │   │   ├── admin-dch/
│       │   │   ├── admin-paie/
│       │   │   └── employee/
│       │   ├── components/           # Screenshots des composants
│       │   │   ├── buttons/
│       │   │   ├── forms/
│       │   │   ├── cards/
│       │   │   └── tables/
│       │   └── states/               # Screenshots des états
│       │       ├── hover/
│       │       ├── active/
│       │       ├── focus/
│       │       ├── error/
│       │       └── disabled/
│       ├── specifications/           # Spécifications design (PDF/Docs)
│       │   ├── color-palette.pdf
│       │   ├── typography-guide.pdf
│       │   ├── spacing-system.pdf
│       │   ├── component-specs.pdf
│       │   └── interaction-guide.pdf
│       └── assets/                   # Assets fournis par designers
│           ├── images/
│           ├── icons/
│           └── fonts/
├── src/
│   ├── app/                          # Next.js App Router
│   │   ├── (auth)/                   # Route group: Authentification (commun)
│   │   │   ├── login/
│   │   │   │   └── page.tsx
│   │   │   ├── mot-de-passe-oublie/
│   │   │   │   └── page.tsx
│   │   │   └── layout.tsx
│   │   ├── (admin)/                  # Route group: ESPACE ADMIN (DCH + PAIE)
│   │   │   ├── admin/
│   │   │   │   ├── dashboard/        # Dashboard Admin global
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── dch/              # Sous-espace DCH - Capital Humain
│   │   │   │   │   ├── employes/
│   │   │   │   │   │   ├── page.tsx
│   │   │   │   │   │   ├── [id]/
│   │   │   │   │   │   └── nouveau/
│   │   │   │   │   ├── congés/
│   │   │   │   │   │   ├── page.tsx
│   │   │   │   │   │   ├── demandes/
│   │   │   │   │   │   └── validation/
│   │   │   │   │   ├── recrutement/
│   │   │   │   │   │   ├── page.tsx
│   │   │   │   │   │   ├── candidats/
│   │   │   │   │   │   └── offres/
│   │   │   │   │   ├── formations/
│   │   │   │   │   │   ├── page.tsx
│   │   │   │   │   │   ├── catalogue/
│   │   │   │   │   │   └── inscriptions/
│   │   │   │   │   ├── evaluations/
│   │   │   │   │   │   ├── page.tsx
│   │   │   │   │   │   ├── entretiens/
│   │   │   │   │   │   └── objectifs/
│   │   │   │   │   └── administration/
│   │   │   │   │       ├── page.tsx
│   │   │   │   │       ├── parametres/
│   │   │   │   │       └── rapports/
│   │   │   │   ├── paie/             # Sous-espace PAIE - Interconnecté avec DCH
│   │   │   │   │   ├── cycles/
│   │   │   │   │   │   ├── page.tsx
│   │   │   │   │   │   ├── [cycleId]/
│   │   │   │   │   │   └── nouveau/
│   │   │   │   │   ├── eva/
│   │   │   │   │   │   ├── page.tsx
│   │   │   │   │   │   ├── saisie/
│   │   │   │   │   │   └── validation/
│   │   │   │   │   ├── bulletins/
│   │   │   │   │   │   ├── page.tsx
│   │   │   │   │   │   ├── pre-bulletins/
│   │   │   │   │   │   └── archives/
│   │   │   │   │   ├── workflow/
│   │   │   │   │   │   ├── page.tsx
│   │   │   │   │   │   ├── etapes/
│   │   │   │   │   │   └── approbations/
│   │   │   │   │   ├── signatures/
│   │   │   │   │   │   ├── page.tsx
│   │   │   │   │   │   └── otp/
│   │   │   │   │   ├── virements/
│   │   │   │   │   │   ├── page.tsx
│   │   │   │   │   │   ├── generation/
│   │   │   │   │   │   └── suivi/
│   │   │   │   │   └── administration/
│   │   │   │   │       ├── page.tsx
│   │   │   │   │       ├── parametres/
│   │   │   │   │       └── rapports/
│   │   │   │   └── layout.tsx
│   │   │   └── layout.tsx
│   │   ├── (employee)/               # Route group: ESPACE EMPLOYÉ
│   │   │   ├── employee/
│   │   │   │   ├── dashboard/        # Dashboard Employé
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── profil/            # Profil personnel
│   │   │   │   │   ├── page.tsx
│   │   │   │   │   ├── informations/
│   │   │   │   │   └── modifications/
│   │   │   │   ├── mes-conges/       # Mes congés
│   │   │   │   │   ├── page.tsx
│   │   │   │   │   ├── demande/
│   │   │   │   │   ├── historique/
│   │   │   │   │   └── solde/
│   │   │   │   ├── mes-bulletins/     # Mes bulletins de paie
│   │   │   │   │   ├── page.tsx
│   │   │   │   │   ├── actuels/
│   │   │   │   │   └── archives/
│   │   │   │   ├── mes-formations/   # Mes formations
│   │   │   │   │   ├── page.tsx
│   │   │   │   │   ├── catalogue/
│   │   │   │   │   └── mes-inscriptions/
│   │   │   │   ├── mes-evaluations/  # Mes évaluations
│   │   │   │   │   ├── page.tsx
│   │   │   │   │   ├── objectifs/
│   │   │   │   │   └── resultats/
│   │   │   │   ├── documents/         # Documents partagés
│   │   │   │   │   ├── page.tsx
│   │   │   │   │   ├── contracts/
│   │   │   │   │   └── certificates/
│   │   │   │   └── layout.tsx
│   │   │   └── layout.tsx
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── globals.css
│   │   ├── not-found.tsx
│   │   ├── error.tsx
│   │   └── providers.tsx
│   ├── domains/                      # Domain-Driven Design Structure
│   │   ├── dch/                      # Domaine DCH - Capital Humain (Admin)
│   │   │   ├── employees/
│   │   │   │   ├── components/
│   │   │   │   │   ├── EmployeeCard.tsx
│   │   │   │   │   ├── EmployeeForm.tsx
│   │   │   │   │   ├── EmployeeList.tsx
│   │   │   │   │   └── EmployeeProfile.tsx
│   │   │   │   ├── hooks/
│   │   │   │   │   ├── useEmployees.ts
│   │   │   │   │   ├── useEmployeeProfile.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── services/
│   │   │   │   │   ├── employees.service.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── store/
│   │   │   │   │   ├── employees.store.ts
│   │   │   │   │   └── index.ts
│   │   │   │   └── types/
│   │   │   │       ├── employee.types.ts
│   │   │   │       └── index.ts
│   │   │   ├── leave/
│   │   │   │   ├── components/
│   │   │   │   │   ├── LeaveRequestForm.tsx
│   │   │   │   │   ├── LeaveCalendar.tsx
│   │   │   │   │   └── LeaveApproval.tsx
│   │   │   │   ├── hooks/
│   │   │   │   │   ├── useLeaveRequests.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── services/
│   │   │   │   │   ├── leave.service.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── store/
│   │   │   │   │   ├── leave.store.ts
│   │   │   │   │   └── index.ts
│   │   │   │   └── types/
│   │   │   │       ├── leave.types.ts
│   │   │   │       └── index.ts
│   │   │   ├── recruitment/
│   │   │   │   ├── components/
│   │   │   │   │   ├── CandidateForm.tsx
│   │   │   │   │   ├── JobOfferCard.tsx
│   │   │   │   │   └── InterviewScheduler.tsx
│   │   │   │   ├── hooks/
│   │   │   │   │   ├── useRecruitment.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── services/
│   │   │   │   │   ├── recruitment.service.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── store/
│   │   │   │   │   ├── recruitment.store.ts
│   │   │   │   │   └── index.ts
│   │   │   │   └── types/
│   │   │   │       ├── recruitment.types.ts
│   │   │   │       └── index.ts
│   │   │   ├── training/
│   │   │   │   ├── components/
│   │   │   │   │   ├── TrainingCatalog.tsx
│   │   │   │   │   ├── EnrollmentForm.tsx
│   │   │   │   │   └── CertificateViewer.tsx
│   │   │   │   ├── hooks/
│   │   │   │   │   ├── useTraining.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── services/
│   │   │   │   │   ├── training.service.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── store/
│   │   │   │   │   ├── training.store.ts
│   │   │   │   │   └── index.ts
│   │   │   │   └── types/
│   │   │   │       ├── training.types.ts
│   │   │   │       └── index.ts
│   │   │   ├── performance/
│   │   │   │   ├── components/
│   │   │   │   │   ├── EvaluationForm.tsx
│   │   │   │   │   ├── ObjectiveTracker.tsx
│   │   │   │   │   └── InterviewSummary.tsx
│   │   │   │   ├── hooks/
│   │   │   │   │   ├── usePerformance.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── services/
│   │   │   │   │   ├── performance.service.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── store/
│   │   │   │   │   ├── performance.store.ts
│   │   │   │   │   └── index.ts
│   │   │   │   └── types/
│   │   │   │       ├── performance.types.ts
│   │   │   │       └── index.ts
│   │   │   └── index.ts
│   │   ├── paie/                     # Domaine PAIE - Interconnecté avec DCH (Admin)
│   │   │   ├── cycles/
│   │   │   │   ├── components/
│   │   │   │   │   ├── CycleSelector.tsx
│   │   │   │   │   ├── CycleStatusCard.tsx
│   │   │   │   │   └── CycleHistory.tsx
│   │   │   │   ├── hooks/
│   │   │   │   │   ├── usePayrollCycles.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── services/
│   │   │   │   │   ├── cycles.service.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── store/
│   │   │   │   │   ├── cycles.store.ts
│   │   │   │   │   └── index.ts
│   │   │   │   └── types/
│   │   │   │       ├── cycle.types.ts
│   │   │   │       └── index.ts
│   │   │   ├── eva/
│   │   │   │   ├── components/
│   │   │   │   │   ├── EVADataGrid.tsx
│   │   │   │   │   ├── EVAValidationPanel.tsx
│   │   │   │   │   └── EVAHistory.tsx
│   │   │   │   ├── hooks/
│   │   │   │   │   ├── useEVA.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── services/
│   │   │   │   │   ├── eva.service.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── store/
│   │   │   │   │   ├── eva.store.ts
│   │   │   │   │   └── index.ts
│   │   │   │   └── types/
│   │   │   │       ├── eva.types.ts
│   │   │   │       └── index.ts
│   │   │   ├── bulletins/
│   │   │   │   ├── components/
│   │   │   │   │   ├── BulletinViewer.tsx
│   │   │   │   │   ├── BulletinGenerator.tsx
│   │   │   │   │   └── BulletinArchive.tsx
│   │   │   │   ├── hooks/
│   │   │   │   │   ├── useBulletins.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── services/
│   │   │   │   │   ├── bulletins.service.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── store/
│   │   │   │   │   ├── bulletins.store.ts
│   │   │   │   │   └── index.ts
│   │   │   │   └── types/
│   │   │   │       ├── bulletin.types.ts
│   │   │   │       └── index.ts
│   │   │   ├── workflow/
│   │   │   │   ├── components/
│   │   │   │   │   ├── ProcessStepper.tsx
│   │   │   │   │   ├── WorkflowStageCard.tsx
│   │   │   │   │   └── ApprovalWorkflow.tsx
│   │   │   │   ├── hooks/
│   │   │   │   │   ├── useWorkflow.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── services/
│   │   │   │   │   ├── workflow.service.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── store/
│   │   │   │   │   ├── workflow.store.ts
│   │   │   │   │   └── index.ts
│   │   │   │   └── types/
│   │   │   │       ├── workflow.types.ts
│   │   │   │       └── index.ts
│   │   │   ├── signatures/
│   │   │   │   ├── components/
│   │   │   │   │   ├── ElectronicSignatureWidget.tsx
│   │   │   │   │   ├── OTPVerification.tsx
│   │   │   │   │   └── SignatureHistory.tsx
│   │   │   │   ├── hooks/
│   │   │   │   │   ├── useSignatures.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── services/
│   │   │   │   │   ├── signatures.service.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── store/
│   │   │   │   │   ├── signatures.store.ts
│   │   │   │   │   └── index.ts
│   │   │   │   └── types/
│   │   │   │       ├── signature.types.ts
│   │   │   │       └── index.ts
│   │   │   ├── transfers/
│   │   │   │   ├── components/
│   │   │   │   │   ├── TransferGenerator.tsx
│   │   │   │   │   ├── TransferTracker.tsx
│   │   │   │   │   └── BankFileExport.tsx
│   │   │   │   ├── hooks/
│   │   │   │   │   ├── useTransfers.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── services/
│   │   │   │   │   ├── transfers.service.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── store/
│   │   │   │   │   ├── transfers.store.ts
│   │   │   │   │   └── index.ts
│   │   │   │   └── types/
│   │   │   │       ├── transfer.types.ts
│   │   │   │       └── index.ts
│   │   │   └── index.ts
│   │   ├── employee/                 # Domaine EMPLOYÉ (Espace Employé)
│   │   │   ├── profile/
│   │   │   │   ├── components/
│   │   │   │   │   ├── EmployeeProfileView.tsx
│   │   │   │   │   ├── ProfileEditForm.tsx
│   │   │   │   │   └── AvatarUpload.tsx
│   │   │   │   ├── hooks/
│   │   │   │   │   ├── useEmployeeProfile.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── services/
│   │   │   │   │   ├── profile.service.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── store/
│   │   │   │   │   ├── profile.store.ts
│   │   │   │   │   └── index.ts
│   │   │   │   └── types/
│   │   │   │       ├── profile.types.ts
│   │   │   │       └── index.ts
│   │   │   ├── my-leave/
│   │   │   │   ├── components/
│   │   │   │   │   ├── MyLeaveRequestForm.tsx
│   │   │   │   │   ├── MyLeaveBalance.tsx
│   │   │   │   │   └── MyLeaveHistory.tsx
│   │   │   │   ├── hooks/
│   │   │   │   │   ├── useMyLeave.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── services/
│   │   │   │   │   ├── my-leave.service.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── store/
│   │   │   │   │   ├── my-leave.store.ts
│   │   │   │   │   └── index.ts
│   │   │   │   └── types/
│   │   │   │       ├── my-leave.types.ts
│   │   │   │       └── index.ts
│   │   │   ├── my-bulletins/
│   │   │   │   ├── components/
│   │   │   │   │   ├── MyBulletinViewer.tsx
│   │   │   │   │   ├── MyBulletinList.tsx
│   │   │   │   │   └── BulletinDownload.tsx
│   │   │   │   ├── hooks/
│   │   │   │   │   ├── useMyBulletins.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── services/
│   │   │   │   │   ├── my-bulletins.service.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── store/
│   │   │   │   │   ├── my-bulletins.store.ts
│   │   │   │   │   └── index.ts
│   │   │   │   └── types/
│   │   │   │       ├── my-bulletins.types.ts
│   │   │   │       └── index.ts
│   │   │   ├── my-training/
│   │   │   │   ├── components/
│   │   │   │   │   ├── MyTrainingCatalog.tsx
│   │   │   │   │   ├── MyEnrollments.tsx
│   │   │   │   │   └── MyCertificates.tsx
│   │   │   │   ├── hooks/
│   │   │   │   │   ├── useMyTraining.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── services/
│   │   │   │   │   ├── my-training.service.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── store/
│   │   │   │   │   ├── my-training.store.ts
│   │   │   │   │   └── index.ts
│   │   │   │   └── types/
│   │   │   │       ├── my-training.types.ts
│   │   │   │       └── index.ts
│   │   │   ├── my-performance/
│   │   │   │   ├── components/
│   │   │   │   │   ├── MyObjectives.tsx
│   │   │   │   │   ├── MyEvaluations.tsx
│   │   │   │   │   └── MyFeedback.tsx
│   │   │   │   ├── hooks/
│   │   │   │   │   ├── useMyPerformance.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── services/
│   │   │   │   │   ├── my-performance.service.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── store/
│   │   │   │   │   ├── my-performance.store.ts
│   │   │   │   │   └── index.ts
│   │   │   │   └── types/
│   │   │   │       ├── my-performance.types.ts
│   │   │   │       └── index.ts
│   │   │   ├── documents/
│   │   │   │   ├── components/
│   │   │   │   │   ├── DocumentList.tsx
│   │   │   │   │   ├── DocumentViewer.tsx
│   │   │   │   │   └── DocumentDownload.tsx
│   │   │   │   ├── hooks/
│   │   │   │   │   ├── useDocuments.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── services/
│   │   │   │   │   ├── documents.service.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── store/
│   │   │   │   │   ├── documents.store.ts
│   │   │   │   │   └── index.ts
│   │   │   │   └── types/
│   │   │   │       ├── documents.types.ts
│   │   │   │       └── index.ts
│   │   │   └── index.ts
│   │   └── shared/                   # Domaine partagé (Admin + Employé)
│   │       ├── auth/
│   │       │   ├── components/
│   │       │   │   ├── LoginForm.tsx
│   │       │   │   ├── PasswordReset.tsx
│   │       │   │   └── MFAVerification.tsx
│   │       │   ├── hooks/
│   │       │   │   ├── useAuth.ts
│   │       │   │   └── index.ts
│   │       │   ├── services/
│   │       │   │   ├── auth.service.ts
│   │       │   │   └── index.ts
│   │       │   ├── store/
│   │       │   │   ├── auth.store.ts
│   │       │   │   └── index.ts
│   │       │   └── types/
│   │       │       ├── auth.types.ts
│   │       │       └── index.ts
│   │       ├── employees/
│   │       │   ├── components/
│   │       │   │   ├── EmployeeSelector.tsx
│   │       │   │   ├── EmployeeSearch.tsx
│   │       │   │   └── EmployeeAvatar.tsx
│   │       │   ├── hooks/
│   │       │   │   ├── useEmployee.ts
│   │       │   │   └── index.ts
│   │       │   ├── services/
│   │       │   │   ├── employee.service.ts
│   │       │   │   └── index.ts
│   │       │   ├── store/
│   │       │   │   ├── employee.store.ts
│   │       │   │   └── index.ts
│   │       │   └── types/
│   │       │       ├── employee.types.ts
│   │       │       └── index.ts
│   │       ├── organizations/
│   │       │   ├── components/
│   │       │   │   ├── DepartmentTree.tsx
│   │       │   │   └── SectorSelector.tsx
│   │       │   ├── hooks/
│   │       │   │   ├── useOrganization.ts
│   │       │   │   └── index.ts
│   │       │   ├── services/
│   │       │   │   ├── organization.service.ts
│   │       │   │   └── index.ts
│   │       │   ├── store/
│   │       │   │   ├── organization.store.ts
│   │       │   │   └── index.ts
│   │       │   └── types/
│   │       │       ├── organization.types.ts
│   │       │       └── index.ts
│   │       ├── notifications/
│   │       │   ├── components/
│   │       │   │   ├── NotificationCenter.tsx
│   │       │   │   └── ToastContainer.tsx
│   │       │   ├── hooks/
│   │       │   │   ├── useNotifications.ts
│   │       │   │   └── index.ts
│   │       │   ├── services/
│   │       │   │   ├── notifications.service.ts
│   │       │   │   └── index.ts
│   │       │   ├── store/
│   │       │   │   ├── notifications.store.ts
│   │       │   │   └── index.ts
│   │       │   └── types/
│   │       │       ├── notification.types.ts
│   │       │       └── index.ts
│   │       └── index.ts
│   ├── components/                   # Composants UI génériques
│   │   ├── ui/                       # Shadcn/UI components (BASE TECHNIQUE - NE PAS MODIFIER)
│   │   │   ├── avatar.tsx            # Composant de base brut
│   │   │   ├── button.tsx            # Composant de base brut
│   │   │   ├── card.tsx              # Composant de base brut
│   │   │   ├── input.tsx             # Composant de base brut
│   │   │   ├── select.tsx            # Composant de base brut
│   │   │   └── ...
│   │   ├── layouts/                  # Layouts globaux
│   │   │   ├── MainLayout.tsx
│   │   │   ├── Sidebar.tsx
│   │   │   ├── Header.tsx
│   │   │   ├── AdminLayout.tsx
│   │   │   └── EmployeeLayout.tsx
│   │   └── shared/                   # Composants partagés réutilisables
│   │       ├── LoadingSpinner.tsx
│   │       ├── ErrorBoundary.tsx
│   │       ├── EmptyState.tsx
│   │       └── ConfirmDialog.tsx
│   ├── design-system/                # Design System complet (COUCHE DE PRÉSENTATION)
│   │   ├── tokens/                   # Design Tokens
│   │   │   ├── colors.ts
│   │   │   ├── typography.ts
│   │   │   ├── spacing.ts
│   │   │   ├── borders.ts
│   │   │   ├── shadows.ts
│   │   │   ├── radii.ts
│   │   │   ├── transitions.ts
│   │   │   ├── z-index.ts
│   │   │   └── breakpoints.ts
│   │   ├── themes/                    # Thèmes
│   │   │   ├── light.ts
│   │   │   ├── dark.ts
│   │   │   └── index.ts
│   │   ├── patterns/                 # Patterns de design
│   │   │   ├── buttons/
│   │   │   ├── forms/
│   │   │   ├── cards/
│   │   │   ├── navigation/
│   │   │   └── feedback/
│   │   ├── components/               # Composants design system (WRAPPERS avec tokens)
│   │   │   ├── atoms/                # Composants atomiques (wrappers Shadcn/UI)
│   │   │   │   ├── Button/           # Wrapper autour de @/components/ui/button.tsx
│   │   │   │   ├── Input/            # Wrapper autour de @/components/ui/input.tsx
│   │   │   │   ├── Badge/            # Wrapper autour de @/components/ui/badge.tsx
│   │   │   │   ├── Icon/             # Wrapper autour de Lucide icons
│   │   │   │   └── Avatar/           # Wrapper autour de @/components/ui/avatar.tsx
│   │   │   ├── molecules/            # Composants moléculaires
│   │   │   │   ├── Card/
│   │   │   │   ├── FormField/
│   │   │   │   ├── SearchBar/
│   │   │   │   └── Dropdown/
│   │   │   └── organisms/            # Composants organismes
│   │   │       ├── Header/
│   │   │       ├── Sidebar/
│   │   │       ├── Table/
│   │   │       └── Modal/
│   │   ├── templates/                # Templates de page
│   │   │   ├── DashboardTemplate/
│   │   │   ├── FormTemplate/
│   │   │   └── ListTemplate/
│   │   └── utils/                    # Utilitaires design
│   │       ├── cn.ts
│   │       ├── responsive.ts
│   │       └── accessibility.ts
│   ├── styles/                       # Styles globaux
│   │   ├── globals.css
│   │   ├── variables.css             # Variables CSS (tokens)
│   │   └── animations.css
│   ├── lib/                          # Utilitaires
│   │   ├── utils.ts
│   │   ├── validators.ts
│   │   ├── formatters.ts
│   │   ├── sanitizers.ts
│   │   └── index.ts
│   ├── constants/                    # Constantes
│   │   ├── routes.ts
│   │   ├── api-endpoints.ts
│   │   ├── permissions.ts
│   │   ├── rbac.ts
│   │   └── index.ts
│   ├── config/                       # Configuration
│   │   ├── app.config.ts
│   │   ├── dch.config.ts
│   │   ├── paie.config.ts
│   │   ├── employee.config.ts
│   │   └── index.ts
│   ├── middleware.ts                 # Next.js middleware
│   ├── data/                         # Données mockées (temporaire)
│   │   ├── mockData.ts
│   │   ├── dch-mockData.ts
│   │   ├── paie-mockData.ts
│   │   └── employee-mockData.ts
│   └── providers.tsx                 # Providers React
├── tests/                            # Tests
│   ├── unit/
│   │   ├── domains/
│   │   │   ├── dch/
│   │   │   ├── paie/
│   │   │   ├── employee/
│   │   │   └── shared/
│   ├── integration/
│   └── e2e/
├── .env.example                      # Exemple variables environnement
├── .env.local                        # Variables locales (gitignored)
├── .eslintrc.js                      # Configuration ESLint
├── .prettierrc                       # Configuration Prettier
├── .gitignore
├── .gitattributes
├── package.json
├── package-lock.json
├── tsconfig.json
├── tailwind.config.ts
├── next.config.js
├── jest.config.js                    # Configuration Jest
├── playwright.config.ts              # Configuration Playwright
├── .ownership                        # Propriété des fichiers (anti-conflits IA)
├── .ai-communication                 # Journal modifications IA
├── .cursorrules                      # Règles Cursor AI
├── .ai-system-prompt.md              # Prompt système IA universel
├── prompts/                          # Prompts réutilisables IA
│   ├── code-review.md
│   ├── refactor.md
│   └── test-generation.md
├── .editorconfig                     # Configuration éditeur unifiée
├── .env.example                      # Template variables environnement
├── .env.local                        # Variables locales (gitignored)
├── .env.development                  # Variables développement
├── .env.staging                      # Variables staging
├── .env.production                   # Variables production
├── .env.test                         # Variables tests
├── .eslintrc.js                      # Configuration ESLint
├── .prettierrc                       # Configuration Prettier
├── .prettierignore                   # Fichiers ignorés Prettier
├── .commitlintrc.js                  # Configuration Commitlint (validation messages commit)
├── .husky/                           # Git hooks (validation avant commit)
│   ├── pre-commit                    # Hook avant commit (linting/formatting)
│   ├── commit-msg                    # Hook validation message commit
│   └── prepare-commit-msg            # Hook préparation message commit
├── .stylelintrc.json                 # Configuration Stylelint
├── .markdownlint.json                # Configuration Markdown lint
├── .dockerignore                     # Fichiers ignorés Docker
├── Dockerfile                        # Image Docker production
├── Dockerfile.dev                    # Image Docker développement
├── docker-compose.yml                # Docker Compose dev local
├── docker-compose.prod.yml           # Docker Compose production
├── .nvmrc                            # Version Node.js recommandée
├── .node-version                     # Version Node.js (alternative)
├── docs/                             # Documentation complète (organisée par catégorie)
│   ├── architecture/                 # Documentation architecture
│   │   ├── ARCHITECTURE.md
│   │   ├── API_INTEGRATION.md
│   │   └── SEEG_ARCHITECTURE.md
│   ├── design/                       # Documentation design system
│   │   ├── DESIGN_SYSTEM.md
│   │   ├── design-system-guide.md
│   │   ├── component-library.md
│   │   ├── color-palette.md
│   │   ├── typography-scale.md
│   │   ├── spacing-system.md
│   │   ├── icon-library.md
│   │   ├── animation-guidelines.md
│   │   └── accessibility-guidelines.md
│   ├── ai/                           # Documentation IA
│   │   ├── AI_CONFLICT_PREVENTION.md
│   │   └── AI_TEAM_CONFIGURATION.md
│   ├── project/                      # Documentation projet
│   │   ├── README.md
│   │   ├── CONTRIBUTING.md
│   │   ├── CHANGELOG.md
│   │   ├── MVP_DOCUMENTATION.md
│   │   ├── IMPLEMENTATION_SUMMARY.md
│   │   └── STRUCTURE_COMPARAISON.md
│   ├── standards/                    # Documentation standards
│   │   └── FICHIERS_STANDARDS.md
│   ├── operations/                   # Documentation opérations
│   │   ├── DEPLOYMENT.md
│   │   ├── TROUBLESHOOTING.md
│   │   ├── SECURITY.md
│   │   ├── PERFORMANCE.md
│   │   └── ACCESSIBILITY.md
│   └── reference/                    # Documentation référence
│       └── Question_AI.txt
├── tokens/                           # Tokens design (JSON pour outils)
│   ├── colors.json
│   ├── typography.json
│   ├── spacing.json
│   └── index.json
├── scripts/                          # Scripts utilitaires
│   ├── migrate.sh
│   ├── generate-types.sh
│   ├── clean.sh
│   └── analyze-screenshot.ts
└── .windsurfrules
```

### Avantages de la Nouvelle Structure

1. **Séparation claire Admin/Employé**: Route groups `(admin)` et `(employee)`
2. **Séparation DCH/PAIE**: Sous-espaces dans admin avec layouts spécifiques
3. **Domain-Driven Design**: Chaque domaine est autonome (components, hooks, services, store, types)
4. **Scalabilité**: Facile d'ajouter de nouveaux sous-domaines
5. **Évolutivité**: Préparé pour l'intégration API .NET C#
6. **Tests organisés**: Dossier `tests/` avec structure miroir des domains
7. **Configuration centralisée**: `constants/` et `config/`
8. **Services API**: Préparé pour les appels backend
9. **Données mockées organisées**: Séparées par domaine
10. **Layouts spécifiques**: AdminLayout et EmployeeLayout
11. **Design System complet**: Tokens, thèmes, patterns, composants atomiques/moléculaires/organismes
12. **Intégration Design**: Screenshots organisés pour IA, specifications PDF
13. **Prévention conflits IA**: Fichiers .ownership, .ai-communication
14. **Configuration IA unifiée**: .cursorrules, .ai-system-prompt.md, prompts/
15. **CI/CD complet**: GitHub Actions, Azure DevOps, Docker (hébergement Azure)
16. **Documentation organisée**: Dossier `docs/` par catégories (architecture, design, ai, project, standards, operations, reference)
17. **Environnements multiples**: .env.development, .env.staging, .env.production, .env.test
18. **Qualité code**: ESLint, Prettier, Stylelint, Markdown lint
19. **Tests automatisés**: Jest (unit), Playwright (E2E)
20. **Scripts utilitaires**: Migration, génération types, nettoyage, analyse screenshots
21. **Hiérarchie Design System claire**: Séparation entre Shadcn/UI (base technique) et Design System (présentation avec tokens)

---

### Hiérarchie Design System - Règles d'Utilisation

#### Architecture en 2 Couches

**1. Shadcn/UI (`src/components/ui/`) - BASE TECHNIQUE**
- Rôle: Fournir les composants de base avec accessibilité et fonctionnalités
- Règle: **NE JAMAIS MODIFIER DIRECTEMENT**
- Usage: Utilisé comme composant de base par le Design System
- Exemple: `@/components/ui/button.tsx` = Button brut sans tokens

**2. Design System (`src/design-system/components/`) - COUCHE DE PRÉSENTATION**
- Rôle: Wrapper autour de Shadcn/UI avec design tokens
- Règle: **TOUJOURS UTILISER CES COMPOSANTS**
- Usage: Export unique pour éviter l'ambiguïté
- Exemple: `@/design-system/components/atoms/Button/` = Button stylisé avec tokens

#### Règles d'Import

```typescript
// ❌ MAUVAIS - Import direct depuis Shadcn/UI
import { Button } from '@/components/ui/button';

// ✅ BON - Import depuis Design System
import { Button } from '@/design-system/components/atoms/Button';
```

#### Exemple d'Implémentation

```typescript
// src/design-system/components/atoms/Button/index.tsx
import { Button as ShadcnButton } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { colors } from '@/design-system/tokens/colors';

export const Button = ({ className, variant, ...props }) => {
  return (
    <ShadcnButton
      className={cn(
        // Tokens design system appliqués ici
        variant === 'primary' && colors.brandPrimary,
        className
      )}
      {...props}
    />
  );
};
```

#### Pourquoi cette hiérarchie?

1. **Pas d'ambiguïté**: Un seul point d'import pour chaque composant
2. **Tokens centralisés**: Design tokens appliqués dans le Design System uniquement
3. **Accessibilité garantie**: Shadcn/UI fournit l'accessibilité de base
4. **Maintenabilité**: Mise à jour de Shadcn/UI sans casser le Design System
5. **Flexibilité**: Design System peut être modifié sans toucher à Shadcn/UI

---

## Analyse des Différences

### 1. Structure des Routes

| Aspect | Structure Actuelle | Nouvelle Structure |
|--------|-------------------|-------------------|
| **Espaces** | Un seul espace `dashboard/` | 2 espaces: `(admin)/` et `(employee)/` |
| **Domaines** | Non séparés | DCH et PAIE séparés dans `(admin)/` |
| **Layouts** | Un layout `dashboard/layout.tsx` | Layouts spécifiques par espace |
| **Organisation** | Plate dans `dashboard/` | Hiérarchique avec sous-dossiers |

### 2. Organisation du Code

| Aspect | Structure Actuelle | Nouvelle Structure |
|--------|-------------------|-------------------|
| **Composants** | Racine `components/` | `domains/*/components/` + `components/shared/` |
| **Hooks** | `hooks/` (2 fichiers) | `domains/*/hooks/` (par domaine) |
| **Services** | Absent | `domains/*/services/` (par domaine) |
| **Stores** | `store/` (monolithique) | `domains/*/store/` (un par domaine) |
| **Types** | `types/` (2 fichiers) | `domains/*/types/` (par domaine) |
| **Utils** | `lib/` (mélangé) | `lib/` (utils purs) + `data/` (mock) |

### 3. Nouveaux Dossiers

| Dossier | Purpose |
|---------|---------|
| `domains/` | Domain-Driven Design structure |
| `constants/` | Constantes centralisées |
| `config/` | Configuration par domaine |
| `data/` | Données mockées organisées |
| `tests/` | Tests unitaires, integration, E2E |
| `.github/` | GitHub Actions workflows |
| `.vscode/` | Configuration VS Code partagée |
| `.windsurf/` | Configuration Windsurf |

### 4. Fichiers de Configuration

| Fichier | Purpose |
|---------|---------|
| `.env.example` | Documentation variables environnement |
| `.eslintrc.js` | Configuration ESLint explicite |
| `.prettierrc` | Configuration Prettier explicite |
| `jest.config.js` | Configuration Jest |
| `playwright.config.ts` | Configuration Playwright |

---

## Plan de Migration

### Phase 1: Préparation (Ne pas modifier le code existant)

1. **Créer les nouveaux dossiers vides**
   - `domains/`
   - `constants/`
   - `config/`
   - `data/`
   - `tests/`
   - `.github/`
   - `.vscode/`
   - `.windsurf/`

2. **Créer les fichiers de configuration**
   - `.env.example`
   - `.eslintrc.js`
   - `.prettierrc`
   - `jest.config.js`
   - `playwright.config.ts`

### Phase 2: Migration du Code (Étape par étape)

1. **Migrer les composants**
   - Déplacer `components/ui/*` → `components/ui/` (déjà au bon endroit)
   - Déplacer `components/dashboard/*` → `components/layouts/`
   - Déplacer `components/*` (métier) vers `domains/paie/components/`

2. **Migrer les stores**
   - Séparer `store/payrollStore.ts` en plusieurs stores
   - Créer `domains/paie/store/cycles.store.ts`
   - Créer `domains/paie/store/eva.store.ts`
   - Créer `domains/paie/store/bulletins.store.ts`
   - Créer `domains/paie/store/workflow.store.ts`
   - Créer `domains/paie/store/signatures.store.ts`
   - Créer `domains/paie/store/transfers.store.ts`
   - Créer `domains/shared/store/auth.store.ts`
   - Créer `domains/shared/store/employees.store.ts`

3. **Migrer les types**
   - Déplacer `types/payroll.ts` → `domains/paie/types/`
   - Séparer en plusieurs fichiers types
   - Créer `domains/shared/types/auth.types.ts`
   - Créer `domains/shared/types/employee.types.ts`

4. **Migrer les hooks**
   - Déplacer `hooks/usePayrollProcess.ts` → `domains/paie/hooks/`
   - Créer `domains/paie/hooks/index.ts`

5. **Migrer les données mockées**
   - Déplacer `lib/mockData.ts` → `data/paie-mockData.ts`
   - Créer `data/dch-mockData.ts`
   - Créer `data/employee-mockData.ts`

6. **Créer les services**
   - Créer `domains/paie/services/cycles.service.ts`
   - Créer `domains/paie/services/eva.service.ts`
   - Créer `domains/shared/services/auth.service.ts`

7. **Créer les constantes**
   - Créer `constants/routes.ts`
   - Créer `constants/api-endpoints.ts`
   - Créer `constants/permissions.ts`
   - Créer `constants/rbac.ts`

8. **Créer les configurations**
   - Créer `config/app.config.ts`
   - Créer `config/paie.config.ts`

### Phase 3: Réorganisation des Routes

1. **Créer les route groups**
   - Créer `app/(auth)/`
   - Créer `app/(admin)/`
   - Créer `app/(employee)/`

2. **Migrer les pages existantes**
   - Déplacer `app/login/*` → `app/(auth)/login/`
   - Déplacer `app/dashboard/*` → `app/(admin)/admin/paie/`
   - Créer `app/(admin)/admin/dch/` (nouveau)
   - Créer `app/(employee)/employee/` (nouveau)

3. **Créer les layouts**
   - Créer `app/(auth)/layout.tsx`
   - Créer `app/(admin)/layout.tsx`
   - Créer `app/(employee)/layout.tsx`

### Phase 4: Nettoyage

1. **Supprimer les anciens dossiers vides**
2. **Mettre à jour les imports dans tous les fichiers**
3. **Tester l'application**
4. **Mettre à jour la documentation**

---

## Conclusion

La nouvelle structure est **optimisée pour une équipe de 3 développeurs** travaillant sur une application entreprise avec:
- **2 espaces**: Admin (DCH + PAIE) et Employé
- **Architecture DDD**: Domaines autonomes et scalables
- **Préparation API**: Services et constants prêts pour l'intégration .NET C#
- **Tests organisés**: Structure miroir pour faciliter les tests
- **Configuration centralisée**: Constants et config pour éviter la duplication

Cette structure respecte les règles définies dans `.windsurfrules` et les bonnes pratiques de l'industrie pour les applications entreprises.

---

**Document généré**: Avril 2026  
**Projet**: CNXOne Paie - SEEG  
**Version**: 1.0
