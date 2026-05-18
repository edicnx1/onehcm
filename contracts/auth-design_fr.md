# Authentification, autorisation et pooling de connexions

## 1. Authentification — JWT émis via l'IdP de l'entreprise

```
┌──────────┐  1. /authorize        ┌─────────────┐
│ Browser  │ ────────────────────► │     IdP     │  (Keycloak / Entra ID / OIDC)
│ (Next.js)│ ◄──────auth_code──── │             │
└────┬─────┘                       └─────────────┘
     │ 2. POST /v1/auth/token  { code, redirect_uri }
     ▼
┌──────────┐  3. valide le code auprès de l'IdP   ┌──────────┐
│  C# API  │ ──────────────────────────────────► │   IdP    │
│  Kestrel │ ◄── id_token + access_token ─────── │ (back-ch)│
└────┬─────┘                                      └──────────┘
     │ 4. forge un JWT SEEG (signé RS256)
     │    inclut : sub, email, roles[], employee_id?, exp 60min
     ▼
   Le navigateur stocke access_token en mémoire (PAS localStorage),
   refresh_token en cookie HttpOnly + Secure + SameSite=Lax.
```

### Claims du JWT (émis par l'API C#)
```json
{
  "iss": "https://api.seeg.local",
  "aud": "seeg-frontend",
  "sub": "u_4f9c…",
  "email": "user@seeg.ga",
  "name": "Eudes Ulrich BOUGNOMBO",
  "roles": ["paie", "manager"],
  "employee_id": 8141,
  "iat": 1746360000,
  "exp": 1746363600,
  "jti": "…"
}
```

* **Algorithme :** RS256. Clé privée en coffre, JWKS public sur
  `/.well-known/jwks.json`.
* **Refresh :** rotating refresh tokens, TTL 8 h, en cookie HttpOnly.
* **Révocation :** liste noire `jti` dans Redis (TTL = `exp` restant).
* **Pourquoi forger notre JWT plutôt que de relayer celui de l'IdP ?**
  Pour embarquer les `roles` résolus et `employee_id` ⇒ chaque appel aval
  est en O(1) (pas d'aller-retour IdP par requête).

### Exigences IdP
- OIDC/OAuth2 avec PKCE.
- Scopes requis : `openid email profile groups`.
- Le mapping groupe → rôle est dans `appsettings.json` :
  ```json
  "RoleMapping": {
    "seeg-payroll-admins": "admin",
    "seeg-hr":             "hr",
    "seeg-paie":           "paie",
    "seeg-managers":       "manager",
    "seeg-employees":      "employee",
    "seeg-bi":             "bi"
  }
  ```

## 2. Autorisation — matrice RBAC

| Rôle     | Portée                                                                |
|----------|-----------------------------------------------------------------------|
| admin    | Tout. Inclut admin user/role et replay des événements d'audit.        |
| hr       | Lecture tous employés + bulletins. Édite hr.* (person, employee, banque). |
| paie     | Lecture tous bulletins, édite `pay.period_input`, déclenche recalcul moteur. |
| manager  | Lecture employés & bulletins de ses subordonnés (work-unit).           |
| employee | Lecture de son propre dossier + bulletins + documents.                 |
| bi       | Lecture du schéma `reporting` uniquement (pas de PII via jointures).   |

L'autorisation est appliquée à **deux niveaux** :

1. **API (C#)** — attributs `[Authorize(Policy = "CanReadPayslip")]` qui
   évaluent les claims du JWT + la ressource demandée
   (ex. `payslip.employee_id == jwt.employee_id || jwt.roles ∩ {hr,paie,admin}`).
2. **Base** — utilisateurs Postgres distincts par portée (voir §4). L'app C#
   sélectionne le bon pool selon le type de requête (lecture vs écriture vs moteur).

> **Defence in depth.** Si un check authz API est manqué, le pire qu'une
> connexion `seeg_api_ro` puisse faire est `SELECT` sur les tables non-`audit`.
> L'élévation de privilèges nécessite un bug API **et** un mauvais utilisateur DB.

## 3. Côté frontend

- Les tokens ne touchent jamais `localStorage`.
- `access_token` vit en mémoire (store Zustand, perdu à la fermeture d'onglet).
- `refresh_token` vit en cookie HttpOnly posé par l'API sur `/auth/token`.
- Refresh silencieux à `exp - 60s` ; échec ⇒ redirection IdP.
- Le `queryFn` TanStack Query injecte `Authorization: Bearer …`.
- 401 ⇒ tentative de refresh + retry ; nouvel échec ⇒ redirection login.

## 4. Rôles PostgreSQL & pooling

### Rôles déjà créés par [sql/02_roles_and_grants.sql](../sql/02_roles_and_grants.sql)

| Rôle de groupe | Portée                                                                  |
|----------------|-------------------------------------------------------------------------|
| `seeg_app_ro`  | `SELECT` sur core/hr/time_/pay/rules/legacy_compat/reporting (pas audit) |
| `seeg_app_rw`  | CUD sur `hr.*`, `time_.*`, `pay.period_input`, `pay.payment_batch`, `pay.payslip_document`. SELECT ailleurs. |
| `seeg_engine`  | CUD complet sur `pay.*` et `rules.*`, SELECT sur hr/core/time_           |
| `seeg_etl`     | CUD complet sur tous les schémas sauf `audit`                            |
| `seeg_reporter`| `SELECT` sur `reporting` seulement                                       |

Logins (membres d'un seul groupe chacun) :
`seeg_api`, `seeg_api_ro`, `seeg_engine_svc`, `seeg_etl_svc`, `seeg_bi`.

### Topologie du pooler

```
┌──────────────┐   ┌──────────────┐
│  C# API      │   │ Engine (C++) │
└──────┬───────┘   └──────┬───────┘
       │                   │
       │   pools en mode transaction
       ▼                   ▼
┌────────────────────────────────────┐
│        PgBouncer (un process)      │
│  ┌────────┐ ┌────────┐ ┌─────────┐ │
│  │seeg_api│ │seeg_api│ │seeg_eng…│ │
│  │_rw     │ │_ro     │ │ine_svc  │ │
│  │ pool=20│ │ pool=40│ │ pool= 8 │ │
│  └────────┘ └────────┘ └─────────┘ │
└──────────────┬─────────────────────┘
               ▼
        ┌────────────┐
        │ PostgreSQL │  max_connections = 200
        │     16     │  shared_buffers  = 25% RAM
        └────────────┘
```

Squelette `pgbouncer.ini` recommandé :
```ini
[databases]
seeg_rw     = host=pg port=5432 dbname=seeg user=seeg_api        pool_mode=transaction
seeg_ro     = host=pg port=5432 dbname=seeg user=seeg_api_ro     pool_mode=transaction
seeg_engine = host=pg port=5432 dbname=seeg user=seeg_engine_svc pool_mode=session
seeg_bi     = host=pg port=5432 dbname=seeg user=seeg_bi         pool_mode=transaction

[pgbouncer]
listen_port  = 6432
listen_addr  = 0.0.0.0
auth_type    = scram-sha-256
auth_file    = /etc/pgbouncer/userlist.txt
max_client_conn = 1000
default_pool_size = 20
reserve_pool_size = 5
server_idle_timeout = 600
query_wait_timeout = 30
```

### Configuration des pools C# (Npgsql)

`appsettings.json` (par environnement, secrets injectés depuis le coffre) :
```jsonc
{
  "ConnectionStrings": {
    "Pg_RW":     "Host=pgbouncer;Port=6432;Database=seeg_rw;Username=seeg_api;Password=$(SEEG_API_PWD);Pooling=true;Maximum Pool Size=40;Minimum Pool Size=2;No Reset On Close=true",
    "Pg_RO":     "Host=pgbouncer;Port=6432;Database=seeg_ro;Username=seeg_api_ro;Password=$(SEEG_API_RO_PWD);Pooling=true;Maximum Pool Size=80;Minimum Pool Size=4;No Reset On Close=true"
  }
}
```

Heuristiques :
- Utiliser `Pg_RO` pour chaque `GET` (lecture seule via `seeg_api_ro`).
- Utiliser `Pg_RW` pour `POST/PUT/PATCH/DELETE` et toute lecture dans une
  transaction d'écriture.
- Toujours `No Reset On Close=true` derrière PgBouncer txn (Npgsql
  envoie sinon `DISCARD ALL` — combat PgBouncer).
- `statement_timeout=30s` posé sur le rôle (dans 02_roles_and_grants.sql),
  une requête ne peut pas geler un slot indéfiniment.

### Pool moteur (C++)

Le moteur de recalcul est long-running et a besoin de prepared statements,
de tables temp de session, et de `SET LOCAL`. Donc :

* Pool **mode session** (`seeg_engine`).
* Faible nombre (`pool_size=8`), connexions long-lived.
* Le moteur emprunte une connexion par worker pour la durée d'un recalcul
  de période, puis la libère.

## 5. Trail d'audit

Tout appel modifiant l'état écrit une ligne dans `audit.event_log` (table créée
dans [sql/03_audit_and_documents.sql](../sql/03_audit_and_documents.sql)) :

```c#
await _audit.LogAsync(new AuditEvent {
    Action     = "EMPLOYEE_UPDATE",
    TargetKind = "employee",
    TargetId   = employeeId.ToString(),
    Diff       = JsonSerializer.SerializeToDocument(new { before, after }),
    RequestId  = HttpContext.TraceIdentifier
});
```

L'accès en lecture est aussi audité pour les endpoints sensibles (détail
employé avec PII, téléchargement de bulletin). L'écriture audit utilise la
même connexion `seeg_api_rw` ⇒ participe à la transaction englobante.

## 6. Questions ouvertes à confirmer avant le freeze sprint-1

1. **Produit IdP.** Keycloak self-hosted ou Entra ID (Azure AD) ?
   Les deux implémentent OIDC ; ne change que l'URL de discovery et le nom
   du group-claim. (Défaut scaffold : Keycloak realm `seeg`.)
2. **Relation manager → subordonnés.** `hr.assignment` ne stocke pas encore
   le lien manager. Options : (a) introduire
   `hr.assignment.reports_to_employee_id`, (b) dériver de la hiérarchie
   `work_unit`. À trancher avant de coder « le manager voit son équipe ».
3. **Droits d'export PII.** Le rôle `bi` doit-il vraiment voir les noms
   employés dans les vues de reporting, ou les hashe-t-on/masque-t-on ?
   Recommandation : masquer par défaut ; ajouter un rôle `seeg_bi_pii`
   séparé si un rapport spécifique le requiert.
