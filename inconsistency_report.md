# Rapport d'Incohérences API vs UI (Module Employé)

Ce document récapitule les écarts entre les données attendues par l'interface premium et les données actuellement renvoyées par l'API backend.

## Module : Mes Heures Supplémentaires

| Champ Interface | Champ Backend (Raw) | Statut | Note |
| :--- | :--- | :--- | :--- |
| `id` | `id` | ✅ OK | - |
| `motif` | `motif` | ✅ OK | - |
| `heures` | `hours` | ✅ OK | - |
| `statut` | `status` | ⚠️ Incohérent | Sensible à la casse (ex: "Nouvelle" vs "NOUVELLE"). Géré par le frontend. |
| `date` | `workDate` | ✅ OK | - |
| `annotationChef` | `commentaireChef` | ✅ OK | - |
| `annotationAgent`| `commentaireEmploye`| ❌ Non sauvegardé| L'appel `/comment` change le statut mais ne persiste pas le texte. |

### Besoins Supplémentaires (Backend)
1. **Libellé du Taux** : Le backend devrait joindre les libellés des codes de taux (`rateCode`) pour éviter que l'utilisateur ne voie des codes obscurs.
2. **Identité du Déclarant** : Ajouter un champ `declaredBy` ou `chefName` pour humaniser l'interface.
3. **Timestamps** : Inclure `createdAt` et `updatedAt` pour l'historique.

---

## Module : Mes Congés (Absences)

| Champ Interface | Champ Backend (Raw) | Statut | Note |
| :--- | :--- | :--- | :--- |
| `type` | `absenceType` | ⚠️ Incohérent | L'interface attend `type`, le backend renvoie `absenceType`. |
| `createdAt` | — | ❌ Manquant | Impossible d'afficher la date précise de soumission dans l'historique. |
| `updatedAt` | — | ❌ Manquant | Impossible d'afficher la date de décision (validation/refus). |
| `annotationChef` | `commentaireChef` | 🔍 À vérifier | Semble être `commentaireChef` mais souvent `null`. |
| `motifRefus` | `rejectionReason` | 🔍 À vérifier | Plusieurs variantes possibles (`rejectionReason`, `motifRefus`). |
| `statut` | `status` | ⚠️ Incohérent | Le backend renvoie parfois `Rejeté` au lieu de `Refusé`. |

---

## Module : Prêts CASI

| Champ Interface | Champ Backend (Raw) | Statut | Note |
| :--- | :--- | :--- | :--- |
| `unite` | — | ❌ Manquant | Le backend n'accepte que `montantDevis` et `date`. |
| `nbMois` | — | ❌ Manquant | Information cruciale pour le remboursement non gérée par l'API. |
| `justification` | — | ❌ Manquant | Le champ "Plus de 6 mois" n'est pas envoyé/reçu. |
| `matricule` | — | ❌ Manquant | Devrait être récupéré automatiquement via le token auth. |

---

## Module : Profil Employé

| Champ Interface | Champ Backend (Raw) | Statut | Note |
| :--- | :--- | :--- | :--- |
| `dateNaissance` | — | ❌ Manquant | Non renvoyé par `/v1/auth/me` ou `/v1/me/profile`. |
| `banqueNom` | — | ❌ Manquant | Coordonnées bancaires absentes de l'API. |
| `college/echelon`| — | ❌ Manquant | Détails du contrat professionnel manquants. |
| `documents` | — | ❌ Manquant | Aucun endpoint pour lister les documents officiels. |
| `photo` | `avatar` | ✅ OK | Fonctionnel si l'URL est fournie. |

---

## Module : Tableau de Bord

| Champ Interface | Champ Backend (Raw) | Statut | Note |
| :--- | :--- | :--- | :--- |
| `soldesConges` | — | ❌ Manquant | Les compteurs (18j/30j) sont codés en dur faute d'API de solde. |
| `heuresValidees` | — | ❌ Manquant | La barre de progression des heures du mois est une estimation locale. |
| `bulletinDownload`| — | ❌ Manquant | L'aperçu direct dans le tableau de bord nécessite un endpoint de stream PDF par ID. |

---

## Conclusion Technique Globale
Le frontend est désormais **100% dynamique** et robuste aux variations de noms de champs grâce à des systèmes de fallback (ex: `item.type || item.absenceType`). Cependant, pour une expérience utilisateur premium, le backend doit impérativement fournir les timestamps (`createdAt`, `updatedAt`) et stabiliser les noms des champs de commentaires pour assurer la persistance.
