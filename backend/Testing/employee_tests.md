# Scénarios de Test : Gestion des Employés & Portail 👥

Ce document récapitule les tests sur l'onboarding Admin et les fonctionnalités du Portail Employé.
_Dernière mise à jour : 11 Mai 2026 (Après stabilisation API, Notifications & Seeding)_

## 🛠️ 1. Administration (US-4.1)

| ID         | Intitulé du Test               | Méthode | Route                                       | Résultat attendu                       | Statut    | Note                              |
| :--------- | :----------------------------- | :------ | :------------------------------------------ | :------------------------------------- | :-------- | :-------------------------------- |
| **ADM-01** | Onboarding Complet (6 onglets) | `POST`  | `/v1/employees`                             | Création complète + Fiche Signalétique | ✅ Validé |                                   |
| **ADM-02** | Unicité du Matricule/Email     | `POST`  | `/v1/employees`                             | Blocage des doublons (409 Conflict)    | ✅ Validé |                                   |
| **ADM-03** | Récupération Dossier Complet   | `GET`   | `/v1/employees/{id}`                        | Lecture des 6 onglets de données       | ✅ Validé | Dates fixées (fini le 0001-01-01) |
| **ADM-04** | Liste & Filtres                | `GET`   | `/v1/employees`                             | Recherche multi-critères fonctionnelle | ✅ Validé |                                   |
| **ADM-05** | Téléchargement Fiche Agent     | `GET`   | `/v1/employees/{id}/fiche-signaletique/pdf` | Export PDF conforme SEEG               | ✅ Validé |                                   |

## 🏠 2. Portail Employé (US 23 à 30)

### 📊 Tableau de bord & Profil

| ID          | Intitulé du Test             | Méthode | Route                | Résultat attendu                       | Statut    | Note                      |
| :---------- | :--------------------------- | :------ | :------------------- | :------------------------------------- | :-------- | :------------------------ |
| **PORT-01** | Consultation Vue Personnelle | `GET`   | `/v1/auth/me`        | Affiche les infos de base et le rôle   | ✅ Validé |                           |
| **PORT-02** | Consultation Profil Complet  | `GET`   | `/v1/employees/{id}` | Accès aux détails (Perso, Pro, Banque) | ✅ Validé | Route stabilisée          |
| **PORT-03** | Mise à jour Coordonnées      | `PATCH` | `/v1/me/profile`     | Modification du tel, adresse ou ville  | ✅ Validé | JSON & Multipart OK |
| **PORT-04** | Dashboard Agent (KPIs)       | `GET`   | `/v1/me/dashboard`   | Solde congés, HS mois, dernier bulletin | ✅ Validé | **NOUVEAU**               |
| **PORT-05** | Référentiel Genres           | `GET`   | `/v1/me/genders`     | Liste Homme/Femme/Autre                | ✅ Validé | **NOUVEAU**               |
| **PORT-06** | Référentiel Échelons         | `GET`   | `/v1/me/echelons`    | Liste des échelons 1 à 14              | ✅ Validé | **NOUVEAU**               |

### ⏱️ Gestion des Temps (RIA)

| ID          | Intitulé du Test            | Méthode | Route                           | Résultat attendu                                              | Statut    | Note                             |
| :---------- | :-------------------------- | :------ | :------------------------------ | :------------------------------------------------------------ | :-------- | :------------------------------- |
| **TIME-01** | Déclaration Heures Sup      | `POST`  | `/v1/time/overtime`             | Déclaration par le Chef de Secteur                            | ✅ Validé | JSON & Multipart OK |
| **TIME-02** | Consultation Historique RIA | `GET`   | `/v1/me/overtime`               | Affiche statut (En cours, Validé, Rejeté)                     | ✅ Validé |                                  |
| **TIME-03** | Commentaire / Contestation  | `PATCH` | `/v1/me/overtime/{id}/comment`  | L'employé laisse un avis (cumulatif)         | ✅ Validé | JSON & Multipart OK       |
| **TIME-06** | Référentiel Types HS        | `GET`   | `/v1/me/overtime/types`         | Liste des codes de majoration pour agent     | ✅ Validé | **NOUVEAU** (Dupliqué)    |
| **TIME-04** | Validation RH finale        | `PATCH` | `/v1/rh/overtime/{id}/validate` | Le RH valide/rejette (Status -> APPROUVEE/REJETEE)            | ✅ Validé | JSON & Multipart OK |
| **TIME-05** | Téléchargement du RIA       | `GET`   | `/v1/time/overtime/{id}/pdf`    | Génération du PDF du relevé d'activité                        | ✅ Validé |                                  |

### 🌴 Gestion des Congés (AE)

| ID           | Intitulé du Test              | Méthode | Route                         | Résultat attendu                      | Statut    | Note                                   |
| :----------- | :---------------------------- | :------ | :---------------------------- | :------------------------------------ | :-------- | :------------------------------------- |
| **LEAVE-01** | Demande de Congé              | `POST`  | `/v1/me/leaves`               | Envoi du formulaire avec pièce jointe | ✅ Validé | JSON & Multipart OK |
| **LEAVE-02** | Suivi des demandes            | `GET`   | `/v1/me/leaves`               | Visualisation de l'état d'avancement  | ✅ Validé |                                        |
| **LEAVE-03** | Validation RH                 | `PATCH` | `/v1/rh/leaves/{id}/validate` | Approbation/Rejet par le RH           | ✅ Validé | JSON & Multipart OK       |
| **LEAVE-04** | Téléchargement Avis Évènement | `GET`   | `/v1/absences/{id}/pdf`       | Génération de l'AE (si APPROUVE)      | ✅ Validé | Puppeteer optimisé                     |

### 💰 Paie & Bulletins

| ID         | Intitulé du Test            | Méthode | Route                         | Résultat attendu                     | Statut    | Note                  |
| :--------- | :-------------------------- | :------ | :---------------------------- | :----------------------------------- | :-------- | :-------------------- |
| **PAY-01** | Liste des bulletins         | `GET`   | `/v1/employees/{id}/payslips` | Historique des bulletins disponibles | ✅ Validé | 3 bulletins par agent |
| **PAY-02** | Téléchargement Bulletin PDF | `GET`   | `/v1/payslips/{id}/pdf`       | Export PDF du bulletin de paie       | ✅ Validé | Puppeteer optimisé    |

### 💰 Paie & Services (CASI)

| ID          | Intitulé du Test            | Méthode | Route                         | Résultat attendu                 | Statut    | Note                         |
| :---------- | :-------------------------- | :------ | :---------------------------- | :------------------------------- | :-------- | :--------------------------- |
| **PAY-01**  | Liste des Bulletins         | `GET`   | `/v1/employees/{id}/payslips` | Historique des mois calculés     | ✅ Validé | Fixé 500 (Casse SQL)         |
| **PAY-02**  | Téléchargement Bulletin PDF | `GET`   | `/v1/payslips/{id}/pdf`       | Export PDF du bulletin de paie   | ✅ Validé | 3 bulletins seedés par agent |
| **CASI-01** | Demande de Prêt CASI        | `POST`  | `/v1/casi/loans`              | Formulaire avec Unité, NbMois, Justif. | ✅ Validé | JSON & Multipart OK |
| **CASI-02** | Suivi des prêts             | `GET`   | `/v1/casi/my-loans`           | État des remboursements et solde | ✅ Validé | Fixé 500 (Dates)             |

## 🛠️ Détails Techniques

- **Fiche Signalétique** : Générée automatiquement lors de `ADM-01`.
- **Notifications** : Système de notification UI (`time_.notification`) intégré aux workflows HS et Congés.
- **AE (Avis d'Évènement)** : Généré via PuppeteerSharp uniquement pour les congés approuvés.
- **RIA** : Le relevé contient le détail des heures déclarées vs confirmées.
- **Sécurité** : Toutes les routes Portail (`/me/` ou `/v1/absences/{id}/pdf`) vérifient que l'ID appartient bien à l'utilisateur connecté.
- **Stabilisation** : Utilisation d'un `Dictionary` insensible à la casse pour tous les mappings Dapper manuels.
- **Data Seeding** : Le point d'accès `/v1/debug/seed` initialise 102 agents avec soldes de congés, prêts CASI et bulletins de paie.
- **Requêtes HTTP** : Toutes les routes `POST`, `PUT` et `PATCH` supportent à la fois les payloads `application/json` et `multipart/form-data`.
