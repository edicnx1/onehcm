# Scénarios de Test : Logs & Audit 🔍

Ce document explique comment vérifier la traçabilité des actions sur la plateforme.

## 📋 Scénarios Validés

| ID           | Intitulé du Test         | Méthode | Route                       | Résultat attendu                        | Statut    |
| :----------- | :----------------------- | :------ | :-------------------------- | :-------------------------------------- | :-------- |
| **AUDIT-01** | Consultation du Journal  | `GET`   | `/v1/audit`                 | Liste chronologique des actions système | ✅ Validé |
| **AUDIT-02** | Filtrage par Utilisateur | `GET`   | `/v1/audit?userId=...`      | Logs spécifiques à un administrateur    | ✅ Validé |
| **AUDIT-03** | Filtrage par Date        | `GET`   | `/v1/audit?from=...&to=...` | Logs sur une période donnée             | ✅ Validé |

## 📖 Méthodologie de Test

Pour valider le bon fonctionnement de l'audit, suivez ce déroulement :

1.  **Réaliser une action** : Connectez-vous, créez un employé ou modifiez un profil (ex: `PUT /v1/employees/100016`).
2.  **Vérifier le log** : Appelez immédiatement la route `GET /v1/audit`.
3.  **Analyse du résultat** :
    - La première ligne de la réponse doit correspondre à votre dernière action.
    - Vérifiez le champ `action` (CREATE, UPDATE, LOGIN, etc.).
    - Vérifiez le champ `newValues` qui contient le détail des données envoyées au format JSON.

## 📅 Formats et Filtres

L'API d'audit supporte plusieurs filtres pour affiner les recherches :

- **Format des Dates** : Utilisez le format ISO `YYYY-MM-DD` (ex: `2026-05-08`).
- **Pagination** : Utilisez `page` et `page_size` (par défaut 50 résultats).
- **Filtres disponibles** :
  - `userId` : ID de l'utilisateur ayant fait l'action.
  - `action` : Type d'action (ex: `LOGIN`, `CREATE`).
  - `entityName` : Type d'objet touché (ex: `Employee`, `User`).

## 🛠️ Détails Techniques

- **Persistance** : Table `core.audit_log`.
- **Automatisme** : Les actions de modification sont capturées automatiquement par le service d'audit.
- **Détails** : Les anciennes et nouvelles valeurs sont stockées pour permettre l'historisation complète (versioning).
