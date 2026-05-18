# Scénarios de Tests : Chef de Secteur (Sector Head)

## Module 8 & 9 — Heures Supplémentaires & Congés

Ce document couvre l'ensemble des **11 routes actives** du portail Chef de Secteur, avec les statuts de validation issus des tests manuels.

---

## 1. Tableau de Bord & Équipe

| ID       | Intitulé                | Méthode | Route                            | Résultat attendu                                                                                          | Statut    | Note                         |
| :------- | :---------------------- | :------ | :------------------------------- | :-------------------------------------------------------------------------------------------------------- | :-------- | :--------------------------- |
| **KP-1** | Dashboard KPIs          | `GET`   | `/v1/chef-secteur/dashboard/kpi` | Effectif, absences du jour, HS mois courant vs mois préc., nb demandes en attente, 5 dernières activités. | ✅ Validé | DTO enrichi, try/catch actif |
| **KP-2** | Liste agents du secteur | `GET`   | `/v1/chef-secteur/employees`     | Agents rattachés via `hr.assignment.manager_id`.                                                          | ✅ Validé | Filtrage réel BD             |

---

## 2. Gestion des Heures Supplémentaires (US-8)

**États du Workflow :** `Nouvelle` → `En attente` → `Validé RH` | `Refusé`.

| ID        | Intitulé              | Méthode | Route                                     | Résultat attendu                                                                                                 | Statut    | Note                                   |
| :-------- | :-------------------- | :------ | :---------------------------------------- | :--------------------------------------------------------------------------------------------------------------- | :-------- | :------------------------------------- |
| **HS-T**  | Référentiel types HS  | `GET`   | `/v1/chef-secteur/overtime/types`         | Liste des 10 types (code, libellé, taux %).                                                                      | ✅ Validé | Alimenté depuis `time_.overtime_types` |
| **HS-1**  | Déclarer des HS       | `POST`  | `/v1/chef-secteur/overtime`               | Statut `Nouvelle`. Heures calculées auto depuis `startTime`/`endTime` (format **HH:mm**). 422 si plage invalide. | ✅ Validé | `hours` absent de la request           |
| **HS-1b** | RateCode invalide     | `POST`  | `/v1/chef-secteur/overtime`               | 422 si `rateCode` inconnu en BD.                                                                                 | ✅ Validé |                                        |
| **HS-1c** | Modifier une HS       | `PUT`   | `/v1/chef-secteur/overtime/{id}`          | Modification possible si statut != `Validé RH` / `Refusé`. Recalcule `hours`, met à jour `chef_secteur_id`, historise l'audit, notifie RH + agent. | ✅ Validé | 403 si l'agent cible n'est pas dans le secteur |
| **HS-2**  | Lister HS de l'équipe | `GET`   | `/v1/chef-secteur/overtime`               | Toutes les déclarations des agents du secteur, triées par date DESC.                                             | ✅ Validé |                                        |
| **HS-3**  | Détail déclaration HS | `GET`   | `/v1/chef-secteur/overtime/{id}`          | Détail + thread de discussion. **404** si l'ID appartient à un autre secteur.                                    | ✅ Validé | Sécurité périmètre active              |
| **HS-4**  | Commenter une HS      | `POST`  | `/v1/chef-secteur/overtime/{id}/comments` | Commentaire ajouté. **403** si l'ID appartient à un autre secteur.                                               | ✅ Validé | Sécurité périmètre active              |

---

## 3. Gestion des Demandes de Congés (US-9)

| ID       | Intitulé                  | Méthode | Route                                   | Résultat attendu                                          | Statut    | Note                      |
| :------- | :------------------------ | :------ | :-------------------------------------- | :-------------------------------------------------------- | :-------- | :------------------------ |
| **CO-1** | Lister congés de l'équipe | `GET`   | `/v1/chef-secteur/leaves`               | Toutes les demandes des agents du secteur.                | ✅ Validé |                           |
| **CO-2** | Détail demande de congé   | `GET`   | `/v1/chef-secteur/leaves/{id}`          | Détail + thread de discussion. **404** si hors périmètre. | ✅ Validé | Sécurité périmètre active |
| **CO-3** | Commenter un congé        | `POST`  | `/v1/chef-secteur/leaves/{id}/comments` | Commentaire ajouté. **403** si hors périmètre.            | ✅ Validé | Sécurité périmètre active |

---

## 4. Codes Erreurs & Sécurité API

| Code    | Situation                                                          |
| :------ | :----------------------------------------------------------------- |
| **201** | Succès création (HS).                                              |
| **200** | Succès lecture (liste ou détail) ou modification d'une HS.          |
| **403** | Tentative de commenter ou modifier une HS/Congé hors secteur.       |
| **404** | Tentative d'accès au détail d'une HS/Congé hors périmètre.         |
| **409** | Tentative de modifier une HS déjà `Validé RH` ou `Refusé`.          |
| **422** | Plage horaire invalide (start >= end) ou RateCode inconnu.         |

---

## 5. Couverture des Routes

| #   | Route                                          | Implémenté | Testé |
| :-- | :--------------------------------------------- | :--------: | :---: |
| 1   | `GET /v1/chef-secteur/dashboard/kpi`           |     ✅     |  ✅   |
| 2   | `GET /v1/chef-secteur/employees`               |     ✅     |  ✅   |
| 3   | `GET /v1/chef-secteur/overtime/types`          |     ✅     |  ✅   |
| 4   | `POST /v1/chef-secteur/overtime`               |     ✅     |  ✅   |
| 5   | `PUT /v1/chef-secteur/overtime/{id}`           |     ✅     |  ✅   |
| 6   | `GET /v1/chef-secteur/overtime`                |     ✅     |  ✅   |
| 7   | `GET /v1/chef-secteur/overtime/{id}`           |     ✅     |  ✅   |
| 8   | `POST /v1/chef-secteur/overtime/{id}/comments` |     ✅     |  ✅   |
| 9   | `GET /v1/chef-secteur/leaves`                  |     ✅     |  ✅   |
| 10  | `GET /v1/chef-secteur/leaves/{id}`             |     ✅     |  ✅   |
| 11  | `POST /v1/chef-secteur/leaves/{id}/comments`   |     ✅     |  ✅   |

---

## 6. Couverture Automatisée

| Fichier | Couverture |
| :------ | :--------- |
| `backend/Seeg.Api.Tests/SectorHeadIntegrationTests.cs` | Couvre les 11 routes Chef de Secteur, les erreurs `422`, `409` et `403` du workflow HS. |
| `backend/Seeg.Api.Tests/TimeIntegrationTests.cs` | Vérifie le cycle création/modification/liste/suppression d'une HS avec les routes actuelles. |
| `backend/Seeg.Api.Tests/SirhWorkflowIntegrationTests.cs` | Vérifie le flux HS transverse : création Chef de Secteur → commentaire agent → validation RH. |

Commande de vérification :

```bash
dotnet test backend/Seeg.Api.Tests/Seeg.Api.Tests.csproj --filter "FullyQualifiedName~SectorHeadIntegrationTests|FullyQualifiedName~TimeIntegrationTests|FullyQualifiedName~SirhWorkflowIntegrationTests"
```
