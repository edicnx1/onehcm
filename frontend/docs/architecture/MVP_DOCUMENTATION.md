# CNXOne Paie - MVP High-End | SEEG

## 📋 Vue d'Ensemble

**CNXOne Paie** est une application SaaS ultra-moderne de gestion de paie pour la Société d'Energie et d'Eau du Gabon (SEEG). Cette application implémente le processus de paie **BPMN Lean CNX 4.0** avec **14 étapes de workflow** et un système **RBAC (Role-Based Access Control)** complet.

### Stack Technologique
- **Framework**: Next.js 15 (App Router)
- **État**: Zustand + React Query
- **UI**: Shadcn/UI + Tailwind CSS
- **Icônes**: Lucide React
- **Animations**: Support Framer Motion (intégrable)
- **Langage**: TypeScript

---

## 🎯 Architecture & Profils Utilisateurs

### 1️⃣ **Chef de Secteur** 
- Vue simplifiée pour la transmission des données RIA/AE
- Suivi de l'état d'avancement par secteur
- Dashboard sectorialisé

### 2️⃣ **Correspondant RH**
- Saisie des Éléments Variables d'Appréciation (EVA)
- Grille interactive avec validation **temps réel**
- Indicateurs de cohérence en temps réel
- Détection des anomalies (ex: heures > 60h ⚠️)

### 3️⃣ **Gestionnaire Paie**
- Exécution du **Moteur de Paie** (simulation)
- Vérification des pré-bulletins
- Gestion des rejets avec boucles de retour
- Dashboard de contrôle

### 4️⃣ **Chef de Service Paie**
- Approbations finales des bulletins
- **Signature électronique sécurisée (OTP)**
- Génération des bulletins finaux
- Workflow d'approbation

### 5️⃣ **DFC (Directeur Finance Comptabilité)**
- Génération des fichiers XML pour virements bancaires
- Export de données d'apurement
- Suivi des virements

### 6️⃣ **Collaborateur**
- Consultation personnelle des bulletins
- Téléchargement PDF

---

## 🔄 Les 14 Étapes du Processus BPMN

```
┌─ ÉTAPE 1: Transmission RIA/AE (Chef Secteur)
├─ ÉTAPE 2: Réception Données (RH)
├─ ÉTAPE 3: Saisie EVA (Correspondant RH)
├─ ÉTAPE 4: Vérification Cohérence (Correspondant RH)
├─ ÉTAPE 5: Correction EVA (Correspondant RH)
├─ ÉTAPE 6: Exécution Moteur Paie (Gestionnaire)
├─ ÉTAPE 7: Vérification Pré-Bulletins (Gestionnaire)
├─ ÉTAPE 8: Contrôle Gestionnaire (Gestionnaire)
├─ ÉTAPE 9: Revue Chef Service (Chef Service)
├─ ÉTAPE 10: Génération Bulletins Finaux (Chef Service)
├─ ÉTAPE 11: Signature Électronique (Chef Service)
├─ ÉTAPE 12: Transmission Bancaire (DFC)
├─ ÉTAPE 13: Suivi Virements (DFC)
└─ ÉTAPE 14: Archivage & Clôture (Chef Service)
```

---

## 🎨 Design System

### Palette de Couleurs (Charte SEEG)
- **Primaire**: Bleu Nuit (#0f172a)
- **Secondaire**: Blanc (#ffffff)
- **Accents**:
  - ✅ Émeraude (#10b981) - Succès & Validation
  - ⚠️ Ambre (#f59e0b) - Alertes & Avertissements
  - ❌ Rouge (#ef4444) - Erreurs & Rejets
  - 💙 Indigo (#4f46e5) - Actions & Workflow

### Typographie
- **Police**: Inter / Geist (via Google Fonts)
- **Style**: Design épuré & minimaliste
- **Transitions**: Fluides (200ms debounce)

---

## 📁 Structure du Projet

```
src/
├── app/
│   ├── layout.tsx              # Layout principal
│   ├── page.tsx                # Page d'accueil
│   ├── globals.css             # Styles globaux
│   └── providers.tsx           # React Query + Zustand
│
├── components/
│   ├── Sidebar.tsx             # Nav bar rétractable
│   ├── Header.tsx              # Header avec sélecteur profil
│   ├── MainLayout.tsx          # Layout wrapper
│   ├── ProcessStepper.tsx      # Visualisation 14 étapes
│   ├── PayrollDashboard.tsx    # Dashboard par profil
│   ├── EVADataGrid.tsx         # Grille saisie EVA
│   ├── BulletinViewer.tsx      # Visualisation PDF
│   ├── ElectronicSignatureWidget.tsx  # Signature OTP
│   ├── PayrollAnalyticsWidget.tsx     # Statistiques secteurs
│   └── ui/                     # Composants Shadcn
│       ├── button.tsx
│       ├── card.tsx
│       ├── input.tsx
│       ├── select.tsx
│       └── ...
│
├── hooks/
│   ├── useEmployees.ts         # Hook employee management
│   └── usePayrollProcess.ts    # Hook workflow simulation
│
├── lib/
│   ├── mockData.ts             # Données mockées complètes
│   └── utils.ts                # Utilitaires
│
├── store/
│   ├── employeeStore.ts        # Store employés (ancien)
│   └── payrollStore.ts         # Store paie + RBAC
│
└── types/
    ├── employee.ts             # Types employé
    └── payroll.ts              # Types paie (14 étapes, profils, etc.)
```

---

## 🚀 Features Principales

### ✅ Gestion des Profils (RBAC)
- Sélecteur de profil dans le Header
- Persistance du profil (localStorage)
- Interfaces adaptées par rôle

### ✅ Visualisation Processus
- **Stepper compacte** (barre en haut)
- **Vue détaillée** avec descriptions
- Indicateurs de status (completed, in-progress, rejected, pending)
- Historique des rejets

### ✅ Saisie EVA Temps Réel
- DataGrid interactive
- Validation cohérence instantanée
- Détection anomalies (heures > 60h, etc.)
- Mise en cache des données

### ✅ Workflow Simulation
- Avancement par étape
- Boucles de rejet avec retour
- Notifications de status
- Audit trail (timestamps, acteurs)

### ✅ Signature Électronique
- Widget OTP (One-Time Password)
- Vérification en 3 étapes
- Hash de signature
- Certificat d'archivage

### ✅ Analytics & Reporting
- État d'avancement par secteur
- Graphiques de progression
- KPIs temps réel

---

## 🛠️ Utilisation

### Installation
```bash
npm install
```

### Développement
```bash
npm run dev
```
Accéder à `http://localhost:3000`

### Build Production
```bash
npm run build
npm start
```

### Lint
```bash
npm run lint
```

---

## 🔑 Points Clés d'Accès

### Accueil
**Route**: `/` (page.tsx)
- Dashboard adaptatif selon le profil
- Gestion automatique du layout

### Sélecteur de Profil
**Lieu**: Header (composant Header.tsx)
- Click sur le bouton profil (haut-droit)
- 6 profils disponibles pour test

### States & Stores

#### Auth Store (useAuthStore)
```typescript
const { currentUser, currentRole, switchRole } = useAuthStore();
```

#### Cycle Store (usePayrollCycleStore)
```typescript
const { currentCycle, updateCycleStage, advanceCycleStage } = usePayrollCycleStore();
```

#### Validation Store (useEmployeePayrollStore)
```typescript
const { variables, validateVariable } = useEmployeePayrollStore();
```

---

## 📊 Données Mockées Incluses

### Utilisateurs (6 profils)
- ✅ Marc Diallo (Chef Secteur)
- ✅ Aïssatou Sy (Correspondant RH)  
- ✅ Moussa Fall (Gestionnaire Paie)
- ✅ Dr. Amadou BA (Chef Service Paie)
- ✅ Directeur Finance (DFC)
- ✅ Jean Ndiaye (Collaborateur)

### Employés (5 test)
- Thierno Diallo
- Fatoumata Sène
- Cheikh Sarr
- Mame Barry
- Awa Gaye

### Cycle de Paie
- **Mois**: Mars 2026
- **Statut**: Processing
- **Étapes**: Partiellement complétées (3-4 en cours)

### Secteurs
- Électricité Ouest (84.4%)
- Électricité Est (87.5%)
- RH - Dakar (100% ✓)

---

## 🎯 Scénarios de Test

### Scenario 1: Chef de Secteur
1. Se connecter en tant que Chef Secteur
2. Voir le dashboard sectorialisé
3. Suivre l'avancement (84.4%)
4. Cliquer "Transmettre RIA/AE"

### Scenario 2: Correspondant RH → Validation
1. Basculer vers Correspondant RH
2. Accéder à "Saisie EVA"
3. Modifier les heures (ex: 70h pour test alerte)
4. Observer la validation temps réel ⚠️
5. Corriger et valider ✓

### Scenario 3: Gestionnaire Paie
1. Basculer vers Gestionnaire Paie
2. Cliquer "Exécuter Moteur de Paie"
3. Attendre la simulation (2-3s)
4. Vérifier les pré-bulletins
5. Test: Approuver ou Rejeter

### Scenario 4: Signature Électronique
1. Basculer vers Chef Service Paie
2. Accéder "Signatures"
3. Cliquer "Signer Bulletins (OTP)"
4. Étape 1: Envoyer OTP (entrée email)
5. Étape 2: Entrer code (000000 pour démo)
6. Étape 3: Succès ✓

### Scenario 5: Export Bancaire (DFC)
1. Basculer vers DFC
2. Cliquer "Générer et Exporter XML"
3. Vérifier le fichier généré
4. Télécharger/Imprimer

---

## 🔐 Sécurité

- ✅ Types TypeScript stricts
- ✅ Validation côté client  
- ✅ OTP simulation pour audit
- ✅ Persistance localStorage (demo)
- ✅ Audit trail complet
- ⚠️ À implémenter: Auth JWT réelle en production

---

## 📱 Responsive

- ✅ Mobile-first design
- ✅ Sidebar collapsible
- ✅ Tables horizontales
- ✅ Touch-friendly buttons (48px min)

---

## 🚀 Améliorations Futures

1. **Backend API Integration**
   - Remplacer mockData par API
   - JWT authentication
   - Rate limiting

2. **Notifications Temps Réel**
   - WebSocket pour les updates
   - Email notifications
   - SMS alerts (critiques)

3. **Analytics Avancés**
   - Chartsjs ou Recharts
   - Rapports personnalisés
   - Export Excel/PDF

4. **Audit & Compliance**
   - Logs complets
   - Signature PDF automatique
   - Archivage légal

5. **Intégrations**
   - API bancaire (virements)
   - Comptabilité (XML CFONB)
   - RH (Paie externe)

---

## 📞 Support

- **Email**: support@seeg.sn
- **Documentation**: [Voir WIKI]
- **Issues**: GitHub Issues

---

## 📄 Licence

© 2026 SEEG - Tous droits réservés
**Confidentiel - Usage interne uniquement**

---

## ✨ Auteur

**Claude - Expert Full-Stack**
Développement & Design: CNXOne Paie MVP
Date: Mars 2026
