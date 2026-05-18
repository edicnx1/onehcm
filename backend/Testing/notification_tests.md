# Scénarios de Test : Notifications 🔔

Ce document récapitule les tests sur le système de notifications (Email et Alertes UI).

## 📋 Scénarios Validés

| ID           | Intitulé du Test         | Méthode | Route                         | Résultat attendu                                        | Statut    |
| :----------- | :----------------------- | :------ | :---------------------------- | :------------------------------------------------------ | :-------- |
| **NOTIF-01** | Envoi d'Email (Template) | `POST`  | `/v1/test/email`              | Email reçu avec le nouveau template SEEG                | ✅ Validé |
| **NOTIF-02** | Lister mes Notifications | `GET`   | `/v1/notifications`           | Retourne la liste des alertes (FAT32 a 3 notifications) | ✅ Validé |
| **NOTIF-03** | Marquer comme lu         | `PATCH` | `/v1/notifications/{id}/read` | La notification passe en `is_read = true`               | ✅ Validé |
| **NOTIF-04** | Tout marquer comme lu    | `POST`  | `/v1/notifications/read-all`  | Toutes les notifications passent en `is_read = true`    | ✅ Validé |

## 📧 Nouveau Template Email

Les emails utilisent désormais un design "Fiche Signalétique" :

- **Couleurs** : Bleu Institutionnel (#004a99) et Or (#ffcc00).
- **Structure** : Header SEEG, Corps aéré, Signature DRH, et Footer légal.
- **Format** : HTML Responsive.

## 📱 Notifications UI (Alertes)

L'utilisateur `FAT32` (ID `100016`) a été pré-configuré avec 3 notifications pour vos tests :

1.  **Success** : "Bienvenue sur le portail".
2.  **Warning** : "Mise à jour Dossier" (données bancaires).
3.  **Info** : "Note de Service" (concernant les congés).

### Comment tester ?

1.  Connectez-vous avec le compte `FAT32`.
2.  Appelez `GET /v1/notifications`.
3.  Vérifiez que vous recevez bien les 3 objets avec leurs types respectifs.

## 🛠️ Détails Techniques

- **Persistance** : Table `core.app_notifications`.
- **Types** : `Info`, `Success`, `Warning`, `Error`.
- **SMTP** : Configuration sécurisée via StartTLS.
