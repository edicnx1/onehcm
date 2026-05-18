# Scénarios de Tests — Gestionnaire Paie

## Modules 10–14 · Tableau de Bord · Calcul · Pré-Bulletins · Validation · Virements

---

## Flux Métier — Vue d'Ensemble

```
ÉTAPE 1       ÉTAPE 2          ÉTAPE 3          ÉTAPE 4           ÉTAPE 5
Dashboard → Vérif. Période → Lancer Calcul → Pré-Bulletins → Validation + Virement
(KPIs)      (prêt/incomplet)  (async + poll)   (review draft)    XML/CSV DFC
```

## Données de Test (à utiliser)

| Utilisateur                    | Alice BIKENE (id=100027, matricule GP-2024-007) | Rôle : Gestionnaire Paie         |
| Période de test principale     | **periodId=293** · Mai 2026 · statut `open`     | 2 pré-bulletins `draft` injectés |
| Période Vierge (A créer)       | **Juillet 2026**                                | Pour test complet de A à Z       |
| Employé FAT32                  | matricule FAT32, id=100016                      | Prêt pour calcul + virement BGFI |
| Période avec bulletins validés | periodId=291 · Mars 2026                        | 99 bulletins `validated` (ETL)   |
| run stuck → reset              | Runs 10, 13 marqués `failed` manuellement       | Ne plus utiliser ces runIds      |

> ⚠️ **Ordre impératif des tests** : DB-1 → PV-x → CA-1 → CA-5 → PB-1 → PB-3 → VA-1 **ou** VA-3 → VI-2 → VI-3

---

## 1. Tableau de Bord (DB)

| ID       | Méthode | Route                   | Corps | Attendu                                                         | Statut    |
| :------- | :------ | :---------------------- | :---- | :-------------------------------------------------------------- | :-------- |
| **DB-1** | `GET`   | `/v1/payroll/dashboard` | —     | 200 · KPIs (masse salariale, agents payés, drafts, dernier run) | ✅ Validé |

---

## 2. Statut des Périodes (PV)

| ID       | Méthode | Route                                       | Paramètres              | Attendu                                | Statut    |
| :------- | :------ | :------------------------------------------ | :---------------------- | :------------------------------------- | :-------- |
| **PV-1** | `GET`   | `/v1/periods`                               | —                       | Liste toutes les périodes              | ✅ Validé |
| **PV-2** | `GET`   | `/v1/payroll/periods/2026/5/status`         | year=2026, month=5      | `PRET_A_CALCULER` · pretACalculer=true | ✅ Validé |
| **PV-3** | `GET`   | `/v1/payroll/periods/{year}/{month}/status` | Mois avec HS en attente | `DONNEES_INCOMPLETES`                  | ✅ Validé |
| **PV-4** | `GET`   | `/v1/payroll/periods/{year}/{month}/status` | Mois avec run running   | `EN_COURS_DE_CALCUL`                   | ✅ Validé |
| **PV-5** | `GET`   | `/v1/payroll/periods/{year}/{month}/status` | Période avec drafts     | `PRE_BULLETINS_GENERES` + nb           | ✅ Validé |

---

## 3. Calcul (CA)

> **Note `dryRun`** : `false` = crée les pré-bulletins. `true` = dry-run (run créé mais 0 pré-bulletins).

| ID       | Méthode | Route                           | Corps                                                                   | Attendu                               | Statut              |
| :------- | :------ | :------------------------------ | :---------------------------------------------------------------------- | :------------------------------------ | :------------------ |
| **CA-1** | `POST`  | `/v1/payroll/calculate`          | `{"year":2026,"month":5,"dryRun":false}`                                | 202 + RunId + pollUrl                 | ✅ Validé           |
| **CA-2** | `POST`  | `/v1/payroll/calculate`          | (même corps, 2e appel)                                                  | 409 `calcul_en_cours`                 | ✅ Validé           |
| **CA-3** | `POST`  | `/v1/payroll/calculate`          | Mois avec HS en attente                                                 | 400 `donnees_incompletes`             | ✅ Validé           |
| **CA-4** | `POST`  | `/v1/payroll/calculate`          | `{"year":2099,"month":1}`                                               | 400 `period_not_found`                | ✅ Validé           |
| **CA-5** | `GET`   | `/v1/calculations/runs/{runId}`  | RunId retourné par CA-1                                                 | statut `succeeded`, employees_count>0 | ✅ Validé (runId=9) |
| **CA-6** | `POST`  | `/v1/payroll/simulate`           | `{"year":2026,"month":5}`                                               | 200 · NbAgents=111, NbBulletinsExistants=2 | ✅ Validé      |
| **CA-7** | `POST`  | `/v1/calculations/preview`       | `{"formula":"SALAIRE_BASE * 0.075","context":{"SALAIRE_BASE":5000000}}` | `{"ok":true,"value":375000}`          | ✅ Validé           |
| **CA-8** | `POST`  | `/v1/payroll/calculate/targeted` | `{"year":2026,"month":5,"matricules":["FAT32"],"dryRun":false}`         | 202 + RunId (Calcul pour agents spécifiques) | ✅ Validé      |

> **Runs bloqués** : si le status endpoint renvoie `EN_COURS_DE_CALCUL` depuis >10 min, c'est un run bloqué. Le système les ignore automatiquement après 10 min (timeout intégré).

---

## 4. Pré-Bulletins (PB)

> **Pré-requis** : CA-1 réussi sur la période 293 (ou les 2 drafts de test sont présents).

| ID       | Méthode | Route                                         | Paramètres         | Attendu                                                 | Statut    |
| :------- | :------ | :-------------------------------------------- | :----------------- | :------------------------------------------------------ | :-------- |
| **PB-1** | `GET`   | `/v1/payroll/pre-bulletins?year=2026&month=5` | —                  | Liste 2 drafts (BOUSSOUGOU, MOMBE EKORO)                | ✅ Validé |
| **PB-2** | `GET`   | `/v1/payroll/pre-bulletins?periodId=293`      | —                  | Même résultat via periodId                              | ✅ Validé |
| **PB-3** | `GET`   | `/v1/payroll/pre-bulletins/{id}`              | id = un id de PB-1 | En-tête + lignes de calcul (peut être vide si 0 lignes) | ✅ Validé |
| **PB-4** | `GET`   | `/v1/periods/293/payslips`                    | —                  | Tous les bulletins de la période                        | ✅ Validé |

---

## 5. Validation → Bulletins Officiels (VA)

> **Pré-requis** : période 293 avec des payslips au statut `draft`.
> Après VA-1, les drafts passent à `validated` et la période passe à `calculated`.
> Après VA-3, les drafts passent à `cancelled` et la période revient à `open`.
> **Tester VA-1 OU VA-3, pas les deux sans remettre les données.**

| ID       | Méthode | Route                                | Corps              | Attendu                                                | Statut        |
| :------- | :------ | :----------------------------------- | :----------------- | :----------------------------------------------------- | :------------ |
| **VA-1** | `POST`  | `/v1/payroll/pre-bulletins/validate` | `{"periodId":293}` | 200 · 2 pré-bulletins validés · période → `calculated` | ✅ Validé     |
| **VA-2** | `POST`  | `/v1/payroll/pre-bulletins/validate` | `{"periodId":291}` | 400 `no_drafts` (bulletins déjà validated)             | ✅ Validé     |
| **VA-3** | `POST`  | `/v1/payroll/pre-bulletins/cancel`   | `{"periodId":293}` | 400 `no_drafts` car VA-1 a déjà validé les bulletins   | ✅ Comportement correct |
| **VA-4** | `POST`  | `/v1/periods/293/validate`           | —                  | Équivalent VA-1 + écritures (Route interne masquée)    | ✅ Validé     |

> **Pour remettre la période 293 en état `draft` après VA-1** (si besoin de retester) :
>
> ```sql
> UPDATE pay.payslip SET status='draft', validated_at=NULL, validated_by=NULL WHERE period_id=293;
> UPDATE pay.period SET status='open' WHERE id=293;
> ```

---

## 6. Virements Bancaires XML/CSV (VI)

> **Pré-requis** : VA-1 réussi (bulletins au statut `validated` pour la période 293).
> Routes visibles dans **Swagger Paie** sous `Gestionnaire Paie | Virements Bancaires`.

| ID       | Méthode | Route                               | Corps                                                     | Attendu                                          | Statut          |
| :------- | :------ | :---------------------------------- | :-------------------------------------------------------- | :----------------------------------------------- | :-------------- |
| **VI-0** | `GET`   | `/v1/payments/banks?periodId=293`   | —                                                         | 200 · `["BGFI"]`                                | ✅ Validé      |
| **VI-1** | `GET`   | `/v1/payments/batches?periodId=293` | —                                                         | 200 · liste vide (aucun lot encore)              | ✅ Validé      |
| **VI-2** | `POST`  | `/v1/payments/batches`              | `{"periodId":293,"bankCode":"BGFI","fileFormat":"XML"}` | 201 · id + bankCode + total + count + format     | ✅ Validé      |
| **VI-3** | `GET`   | `/v1/payments/batches/{id}/file`    | id = batchId retourné par VI-2                            | Téléchargement `.xml`                            | ✅ Validé      |
| **VI-4** | `POST`  | `/v1/payments/batches`              | `{"periodId":293,"bankCode":"UBA","fileFormat":"XML"}`  | 400 `no_payslips` (pas de compte UBA pour ces employés) | ✅ Validé      |
| **VI-5** | `POST`  | `/v1/payments/batches`              | `{"periodId":293,"bankCode":"BGFI","fileFormat":"SINGA"}` | 400 `invalid_format` (`XML` et `CSV` seulement) | ✅ Validé      |

> ⚠️ **Données de test injectées** : comptes bancaires BGFI créés pour les employés 5082 (BOUSSOUGOU) et 5089 (MOMBE EKORO). La requête JOIN `hr.bank_account` filtre sur `bank_code='BGFI'`.

---

## 7. Récapitulatif des Bugs Corrigés

| Bug                           | Cause racine                                          | Fix appliqué                                        |
| :---------------------------- | :---------------------------------------------------- | :-------------------------------------------------- |
| Dashboard 500 `created_at`    | Colonne inexistante dans `pay.payslip`                | Filtrage via JOIN `pay.period.pay_date`             |
| Calculate 400 vide            | Dapper `DateOnly` + colonne `source` inexistante      | Requête dynamic + source retirée                    |
| Simulate 500 `org_id`         | `hr.assignment` n'a pas de colonne `org_id`           | → `hr.employee WHERE org_id=1 AND status='active'`  |
| Pre-bulletins 500             | `ps.created_at` inexistant                            | → `ps.calculated_at`                                |
| Validate 500 vide             | `status='validated'` invalide (CHECK violation)       | → `status='calculated'` + transaction               |
| Cancel tx partielle           | Pas de transaction → rollback impossible              | Transaction ajoutée sur validate ET cancel          |
| Preview 500                   | DTO `Source`/`Inputs` ≠ JSON `formula`/`context`      | DTO renommé → `Formula`/`Context`                   |
| RBAC 403                      | Rôle `"Gestionnaire Paie"` absent des policies        | Toutes les variantes ajoutées dans `RbacPolicies`   |
| Routes SIRH dans Swagger Paie | Groupes absences/time/work-hours avaient `paie`       | Déplacés vers `core-rh`                             |
| Runs bloqués `running`        | `http.User.Sub()` appelé dans `Task.Run` post-dispose | `actorWho` capturé avant `Task.Run` + timeout 10min |
| VA-4 période invalide         | `/v1/periods/{id}/validate` écrivait `status='validated'` dans `pay.period` | Écrit maintenant `status='calculated'` |

---

## 8. Référence HTTP

| Code    | Scénario                                            |
| :------ | :-------------------------------------------------- |
| **200** | Lecture réussie                                     |
| **201** | Création réussie (lot virement)                     |
| **202** | Calcul démarré (async) — retourne RunId             |
| **400** | Données invalides / période introuvable / no_drafts |
| **403** | Rôle insuffisant                                    |
| **404** | Ressource non trouvée                               |
| **409** | Calcul déjà en cours pour cette période             |
| **422** | Erreur de validation (données manquantes)           |
| **500** | Erreur interne (devrait être capturée par le fix)   |

---

## 9. Scénario de Test — Page Vierge (Juillet 2026)

L'objectif est de valider le flux complet sur une période fraîchement créée avec de nouveaux employés (dont FAT32).

### Phase A : Initialisation
| ID | Route | Corps | Attendu |
| :--- | :--- | :--- | :--- |
| **ST-1** | `POST /v1/periods` | `{"label":"Juillet 2026","periodStart":"2026-07-01","periodEnd":"2026-07-31","payDate":"2026-07-25"}` | 201 · Retourne **id=295** |
| **ST-2** | `POST /v1/employees` | *(Remplir tous les onglets incluant IBAN + Photo)* | 201 · Création complète |

### Phase B : Calcul & Validation
| ID | Route | Paramètres | Attendu |
| :--- | :--- | :--- | :--- |
| **ST-3** | `POST /v1/payroll/calculate` | `{"year":2026,"month":7,"dryRun":false}` | 202 · RunId |
| **ST-4** | `GET /v1/calculations/runs/{runId}` | — | `succeeded` · employees_count > 0 (incluant FAT32) |
| **ST-5** | `POST /v1/payroll/pre-bulletins/validate` | `{"periodId":295}` | 200 · Bulletins validés |

### Phase C : Virement (XML)
| ID | Route | Corps | Attendu |
| :--- | :--- | :--- | :--- |
| **ST-6** | `POST /v1/payments/batches` | `{"periodId":295,"bankCode":"BGFI","fileFormat":"XML"}` | 201 · Lot généré avec FAT32 |
| **ST-7** | `GET /v1/payments/batches/{id}/file` | — | Fichier `.xml` contenant les lignes de virement |

---

## 10. Couverture Automatisée

| Fichier | Couverture |
| :------ | :--------- |
| `backend/Seeg.Api.Tests/PayrollManagerIntegrationTests.cs` | Couvre dashboard, périodes, statuts période (`PRE_BULLETINS_GENERES`, `DONNEES_INCOMPLETES`, `EN_COURS_DE_CALCUL`), pré-bulletins, validation/cancel no-drafts, simulate, preview, paiements `banks/batches`, `invalid_format` et `no_payslips`. |
| `backend/Seeg.Api.Tests/PaymentIntegrationTests.cs` | Vérifie les routes de base des lots de virement avec format `XML`. |
| `backend/Seeg.Api.Tests/RealPayrollCalculationTests.cs` | Teste un calcul ciblé réel sur données existantes. |
| `backend/Seeg.Api.Tests/MassPayrollCalculationTests.cs` | Teste des calculs ciblés sur un panel d'agents représentatifs. |

Commande de vérification ciblée :

```bash
dotnet test backend/Seeg.Api.Tests/Seeg.Api.Tests.csproj --filter "FullyQualifiedName~PayrollManagerIntegrationTests|FullyQualifiedName~PaymentIntegrationTests|FullyQualifiedName~RealPayrollCalculationTests|FullyQualifiedName~MassPayrollCalculationTests"
```
