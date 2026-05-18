# Scénarios de Test : Authentification 🔐

Ce document récapitule les tests effectués sur le module d'authentification de la plateforme SEEG.

## 📋 Scénarios Validés

| ID          | Intitulé du Test                      | Méthode | Route                              | Résultat attendu                                      | Statut    |
| :---------- | :------------------------------------ | :------ | :--------------------------------- | :---------------------------------------------------- | :-------- |
| **AUTH-01** | Connexion par Matricule               | `POST`  | `/v1/auth/login`                   | Retourne un AccessToken et le profil utilisateur      | ✅ Validé |
| **AUTH-02** | Connexion Debug (Génération Token)    | `POST`  | `/v1/auth/login-debug`             | Génère un token avec le rôle choisi pour test         | ✅ Validé |
| **AUTH-03** | Échec de connexion (Mauvais MDP)      | `POST`  | `/v1/auth/login`                   | Retourne un code `401 Unauthorized`                   | ✅ Validé |
| **AUTH-04** | Déconnexion                           | `POST`  | `/v1/auth/logout`                  | Invalidation (côté client) de la session              | ✅ Validé |
| **AUTH-05** | Profil utilisateur connecté           | `GET`   | `/v1/auth/me`                      | Retourne les infos décodées du JWT                    | ✅ Validé |
| **AUTH-06** | Demande de réinitialisation           | `POST`  | `/v1/auth/forgot-password`         | Envoi d'un code unique par email                      | ✅ Validé |
| **AUTH-07** | Vérifier le token de réinitialisation | `GET`   | `/v1/auth/reset-password/validate` | Vérifie si le code est encore valide                  | ✅ Validé |
| **AUTH-08** | Réinitialiser le mot de passe         | `POST`  | `/v1/auth/reset-password`          | Mise à jour du hash en base et désactivation du token | ✅ Validé |
| **AUTH-09** | Rafraîchissement du Token             | `POST`  | `/v1/auth/refresh`                 | Génère un nouveau token à partir du refresh token     | ✅ Validé |

## 📖 Détails des Déroulements

### A. Connexion & Session (`AUTH-01` à `AUTH-05`)

- **Login** : L'authentification se fait par `Matricule` (ex: 100015). En cas de succès, le serveur renvoie l'objet utilisateur et un `accessToken`.
- **Me** : Cette route permet au frontend de récupérer l'identité de l'utilisateur à partir du jeton présent dans l'en-tête `Authorization`. Elle est indispensable au chargement initial de l'application.
- **Logout** : La déconnexion vide le cookie de rafraîchissement côté client et révoque le jeton côté serveur (sécurité absolue).

### B. Mot de passe oublié (`AUTH-06` à `AUTH-08`)

- **Étape 1 (Demande)** : L'utilisateur saisit son matricule. Le système génère un token cryptographique et l'envoie par email.
- **Étape 2 (Validation)** : Avant d'afficher le formulaire de nouveau mot de passe, le frontend appelle `/validate` pour vérifier que le lien n'est pas expiré (validité 1 heure).
- **Étape 3 (Mise à jour)** : L'utilisateur saisit son nouveau mot de passe. Le système le hache avec BCrypt et invalide le token de récupération.

## 🔄 Fonctionnement du Refresh Token

Le système utilise une stratégie de rafraîchissement à deux jetons :

- **AccessToken (JWT)** : Jeton de courte durée (60 min). Doit être inclus dans `Authorization: Bearer <token>`.
- **RefreshToken** : Jeton de longue durée (8 heures) stocké dans un **Cookie HttpOnly**.
- **Automatisme** : Le navigateur joint automatiquement le cookie lors de l'appel à `/refresh`. Aucune manipulation manuelle n'est requise dans Swagger ou le Frontend.

## 🛠️ Détails Techniques

- **Sécurité** : Hashage BCrypt (12 rounds).
- **JWT** : Signature RSA256 (Clé privée de 2048 bits).
