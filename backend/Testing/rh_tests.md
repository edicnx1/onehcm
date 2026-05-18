# Scénarios de Tests : Module Correspondant RH & Intégration SIRH

Ce document couvre les **17 routes** du workflow Correspondant RH (validation de la région) et de la nouvelle intégration SIRH.

---

## 1. Création & Intégration d'Employés (Nouveau Flux)

Le flux de création est désormais scindé : le **RH** saisit les données métiers de l'agent, et le **SIRH** lui attribue son accès système.

| ID       | Intitulé                       | Rôle | Méthode | Route                               | Résultat attendu                                                                                                 | Statut    |
| :------- | :----------------------------- | :--- | :------ | :---------------------------------- | :--------------------------------------------------------------------------------------------------------------- | :-------- |
| **RH-1** | Créer un employé (Métier)      | RH   | `POST`  | `/v1/rh/employees`                  | Employé créé avec `status = inactive`. Validation stricte `directionId`.                                         | ✅ Validé (JSON/Multipart) |
| **RH-2** | Générer un matricule           | SIRH | `GET`   | `/v1/sirh/matricule/generate`       | Retourne un matricule numérique (4 chiffres max, ex: `0042`) libre en BD.                                        | ✅ Validé |
| **RH-3** | Intégrer l'employé             | SIRH | `POST`  | `/v1/sirh/employees/{id}/integrate` | Assigne le matricule, l'email SEEG, le rôle, et active le compte.                                               | ✅ Validé |
| **RH-4** | Lister employés (Région)       | RH   | `GET`   | `/v1/rh/employees`                  | Supporte les filtres `search` (nom/matr), `status` et `contrat`.                                                 | ✅ Validé |
| **RH-5** | Détail employé                 | RH   | `GET`   | `/v1/rh/employees/{id}`             | Retourne la fiche complète de l'agent.                                                                          | ✅ Validé |
| **RH-8** | Modifier un employé            | RH   | `PUT`   | `/v1/rh/employees/{id}`             | Mise à jour complète (6 onglets). Mêmes validations que RH-1.                                                    | ✅ Validé |
| **RH-6** | Lister intégrations en attente | SIRH | `GET`   | `/v1/sirh/employees/pending`        | Retourne la liste des employés avec `status = inactive` prêts à être intégrés par le SIRH.                       | ✅ Validé |
| **RH-7** | Consulter référentiels         | RH   | `GET`   | `/v1/referentiels/{type}`           | Accès aux référentiels (jobs, categories, echelons, etc).                | ✅ Validé |
| **RH-9** | Référentiel Échelons           | RH   | `GET`   | `/v1/referentiels/echelons`         | Liste les échelons de 1 à 14.                                                    | ✅ Validé | **NOUVEAU** |
| **RH-10**| Référentiel des Banques         | RH   | `GET`   | `/v1/rh/referentiels/banques`       | Liste des banques avec codes uniques.                                            | ✅ Validé | **NOUVEAU** |
| **RH-11**| Référentiel des Managers        | RH   | `GET`   | `/v1/rh/referentiels/managers`      | Liste des agents ayant le rôle CHEF_SECTEUR.                                     | ✅ Validé | **NOUVEAU** |
| **RH-12**| Référentiels Dupliqués RH      | RH   | `GET`   | `/v1/rh/referentiels/{type}`        | Duplication des tables de correspondances (postes, directions, etc).              | ✅ Validé | **NOUVEAU** |

**Règles de validation strictes (RH-1) :**

- **Normalisation** : Nom, Ville, Lieu de Naissance, Banque sont automatiquement convertis en **MAJUSCULES**.
- **Capitalisation** : Le Prénom est formaté avec une majuscule au début de chaque mot (ex: Jean Robert).
- **Âge** : L'employé doit avoir au moins 10 ans d'écart avec l'année en cours.
- **Email** : L'email personnel est obligatoire. L'email SEEG est saisi **uniquement** lors de l'intégration SIRH.
- **Direction** : Le `directionId` est **obligatoire** et doit correspondre à une direction valide. L'agence (`agenceId`) doit impérativement appartenir à cette direction.
- **Manager** : Le `managerId` est obligatoire et doit impérativement correspondre à un agent ayant le rôle `CHEF_SECTEUR`.
- **Intégrité** : Le Poste, la Catégorie, l'Agence, le Type de Contrat (CDI/CDD/Stage...) et le Mode de Paiement (Virement...) doivent être valides.
- **Format** : Les numéros de téléphone sont stockés en `string` pour supporter les zéros initiaux (ex: 077...).

---

---

## 2. Validation des Heures Supplémentaires (US-22.1)

Le RH agit comme contrôleur avant transmission au Gestionnaire Paie.

| ID       | Intitulé               | Rôle  | Méthode | Route                           | Résultat attendu                                                                                      | Statut    |
| :------- | :--------------------- | :---- | :------ | :------------------------------ | :---------------------------------------------------------------------------------------------------- | :-------- |
| **HS-5** | HS en attente (Région) | RH    | `GET`   | `/v1/rh/overtime/pending`       | Liste des déclarations (`EN_ATTENTE`, `EN_ATTENTE_RH`, `Nouvelle`, `En attente`) filtrées par région. | ✅ Validé |
| **HS-6** | Valider une HS         | RH    | `PATCH` | `/v1/rh/overtime/{id}/validate` | Statut → `Validé RH`. Génération immédiate du **RIA**.                                                | ✅ Validé (JSON/Multipart) |
| **HS-7** | Rejeter une HS         | RH    | `PATCH` | `/v1/rh/overtime/{id}/reject`   | Statut → `Refusé`. **422** si le motif est absent.                                                    | ✅ Validé (JSON/Multipart) |
| **HS-9** | Corriger une HS        | RH    | `PATCH` | `/v1/rh/overtime/{id}/correct`  | Rectification des heures (Signallées/Corrigées). Statut → `EN_ATTENTE_RH`.                                     | ✅ Validé (JSON/Multipart) |
| **HS-8** | Télécharger RIA        | RH/GP | `GET`   | `/v1/rh/overtime/{id}/ria`      | Téléchargement du PDF. **L'ID est celui de la déclaration HS** (à prendre dans HS-5).                          | ✅ Validé |

**Règles de conformité (Cas métier) vérifiées dans HS-5 :**

- **Cas 1** : Écart heures → Le système n'affiche aucune alerte bloquante (statut `OK`).
- **Cas 2** : Doublon → `ConformityStatus.DOUBLON`. Indique une autre déclaration sur le même jour.
- **Cas 3** : Plafond mensuel → Si le cumul excède **40h/mois**, `ConformityStatus.PLAFOND_DEPASSE`.

---

## 3. Validation des Congés

Le RH effectue l'ultime contrôle sur les absences de sa région.

| ID       | Intitulé                   | Rôle  | Méthode | Route                         | Résultat attendu                                                                                  | Statut    |
| :------- | :------------------------- | :---- | :------ | :---------------------------- | :------------------------------------------------------------------------------------------------ | :-------- |
| **CG-1** | Congés en attente (Région) | RH    | `GET`   | `/v1/rh/leaves/pending`       | Liste des demandes. **Récupérer l'ID pour CG-2, CG-3, CG-4 ici**.                              | ✅ Validé |
| **CG-2** | Valider un congé           | RH    | `PATCH` | `/v1/rh/leaves/{id}/validate` | Statut → `Validé RH`. Génération immédiate de l'**AE**.                                        | ✅ Validé (JSON/Multipart) |
| **CG-3** | Rejeter un congé           | RH    | `PATCH` | `/v1/rh/leaves/{id}/reject`   | Statut → `Refusé`. **422** si le motif est absent.                                            | ✅ Validé (JSON/Multipart) |
| **CG-4** | Télécharger AE             | RH/GP | `GET`   | `/v1/rh/leaves/{id}/ae`       | Téléchargement du PDF. **L'ID est celui de l'absence** (à prendre dans CG-1).                                  | ✅ Validé |
| **CG-5** | Télécharger pièce jointe   | RH    | `GET`   | `/v1/rh/leaves/{id}/attachment` | Téléchargement du justificatif (PDF ou PNG uniquement).                                                        | ✅ Validé |

---

## 4. Gestion des Soldes de Congés

Le RH peut consulter et initialiser les compteurs de congés des agents de sa région.

| ID       | Intitulé               | Rôle | Méthode | Route                                  | Résultat attendu                                           | Statut    |
| :------- | :--------------------- | :--- | :------ | :------------------------------------- | :--------------------------------------------------------- | :-------- |
| **SL-1** | Consulter soldes agent | RH   | `GET`   | `/v1/rh/employees/{id}/leave-balances` | Liste des soldes (Année, Type, Acquis, Utilisé, Restant).  | ✅ Validé |
| **SL-2** | Définir/Ajuster solde  | RH   | `POST`  | `/v1/rh/employees/{id}/leave-balances` | Définit le solde pour une année (`year` et `accruedDays`). | ✅ Validé |

---

## Codes Erreurs

| Code    | Situation                                                                  |
| :------ | :------------------------------------------------------------------------- |
| **200** | Opération réussie.                                                         |
| **403** | Accès interdit (mauvais rôle ou tentative d'accès hors région).            |
| **404** | Employé, HS ou Congé introuvable.                                          |
| **409** | Conflit (ex: matricule déjà pris, HS déjà validée/rejetée).                |
| **422** | Erreur de validation (ex: motif de rejet manquant, payload JSON invalide). |

---

## 5. Notes sur les PDF (RIA / AE)

Les endpoints `/ria` et `/ae` retournent un flux binaire (`application/pdf`). Pour les tester dans Swagger :

1. Utilisez le bouton **Execute**.
2. Dans la réponse, cliquez sur le lien **Download file** pour ouvrir ou enregistrer le PDF généré.

---
**Requêtes HTTP** : Toutes les routes `POST`, `PUT` et `PATCH` ont été refactorées pour accepter à la fois les requêtes en `application/json` et `multipart/form-data`.
