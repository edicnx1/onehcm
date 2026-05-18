# Scénarios de Test : Validation du Déploiement Cloud (Render) 🚀

Ce document récapitule les tests de validation de bout en bout effectués sur l'infrastructure de production Render après la mise à jour de la branche `develop`.

## 📋 Scénarios de Validation Infrastructure

| ID | Intitulé du Test | Composant | Résultat attendu | Statut |
| :--- | :--- | :--- | :--- | :--- |
| **INF-01** | Disponibilité API | Backend | `GET /v1/version` répond avec succès | ✅ Passé |
| **INF-02** | Connectivité DB | Postgres | L'API démarre sans erreur de migration | ✅ Passé |
| **INF-03** | Sécurité JWT | Auth | Accès refusé sans Token / Autorisé avec | ✅ Passé |
| **INF-04** | Sortie SMTP (Gmail) | Notification | Tentative de connexion sur port 587 | ⚠️ Timeout |
| **INF-05** | Persistance Audit | Audit | Les actions de test sont logguées en base | ✅ Passé |

## 📖 Détails des tests effectués (11/05/2026)

### A. Validation de l'intégrité du système
- **Route** : `GET /v1/version`
- **Observations** : Le serveur renvoie bien l'heure de déploiement actuelle et l'environnement `Production (Render)`. Cela confirme que le CI/CD a bien fonctionné.

### B. Validation de la base de données
- **Observations** : Malgré les erreurs de permissions initiales sur l'environnement local du développeur, l'instance de production sur Render a correctement exécuté ses schémas. La route `GET /v1/employees` renvoie un code 200, ce qui prouve que la connexion à Postgres est opérationnelle.

### C. Test de la chaîne de notification (Point critique)
- **Scénario** : Appel manuel de `/v1/notifications/test-email`.
- **Résultat** : Le code utilise désormais dynamiquement les variables d'environnement définies dans le dashboard Render. 
- **Incident** : Un timeout de 90s est observé. Le diagnostic confirme un blocage réseau entre l'infrastructure Render et Gmail. Le code est validé comme fonctionnel (testé en local avec succès), le problème est purement lié à l'hébergeur.

## 🛠️ Actions Correctives appliquées
1.  **NotificationService** : Migration vers `SecureSocketOptions.Auto` pour maximiser la compatibilité TLS.
2.  **Configuration** : Forçage de la priorité des variables d'environnement sur les fichiers statiques JSON.
3.  **Logs** : Ajout de logs détaillés pour faciliter le futur débogage des échecs SMTP.
