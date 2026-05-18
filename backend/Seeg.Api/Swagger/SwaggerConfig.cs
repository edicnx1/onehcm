using Microsoft.OpenApi.Models;

namespace Seeg.Api.Swagger;

/// <summary>
/// Configuration centralisée des tags Swagger pour une navigation structurée par module et sous-module.
/// </summary>
public static class SwaggerConfig
{
    public static readonly Dictionary<string, string> TagDescriptions = new()
    {
        // --- Infrastructure & Core ---
        ["Audit Logs"] = "Historique complet de toutes les actions (traçabilité totale).",
        ["Authentification"] = "Connexion, déconnexion et gestion des jetons d'accès (JWT).",
        ["Notifications"] = "Gestion des alertes et communications (Système + Email).",
        ["Système"] = "Maintenance, santé et diagnostic de l'infrastructure API.",

        // --- Admin SIRH ---
        ["Admin SIRH | Configuration Entreprise"] = "Gestion du profil et des informations légales de la SEEG.",
        ["Admin SIRH | Documents de Référence"] = "Gestion de la veille légale et des notes de service.",
        ["Admin SIRH | Gestion des Employés"] = "Fiche agent, création d'employés (6 onglets), affectations et carrière.",
        ["Admin SIRH | Grille Salariale"] = "Gestion des salaires de base et indemnités conventionnelles par catégorie.",
        ["Admin SIRH | Paramètres Légaux"] = "Cotisations sociales, barème IRPP et grilles salariales.",
        ["Admin SIRH | Rubriques de Paie"] = "Configuration du dictionnaire des rubriques et éléments de paie.",
        ["Admin SIRH | Référentiels"] = "Unités de travail, agences, catégories conventionnelles et jours fériés.",
        ["Admin SIRH | Tableaux de Bord"] = "KPIs, alertes administratives et monitoring global.",
        ["Admin SIRH | Supervision RH"] = "Validation des heures supplémentaires (RIA) et des congés (AE).",

        // --- Chef de Secteur ---
        ["Chef de Secteur | Déclarations de Temps"] = "Saisie des heures supplémentaires pour les équipes du secteur.",

        // --- DFC ---
        ["DFC | Comptabilité & Virements"] = "Génération des fichiers de virement (SINGA), écritures comptables et plan comptable.",
        ["DFC | Prêts CASI"] = "Instruction et décision sur les demandes de prêts de la caisse sociale.",

        // --- DSI ---
        ["DSI | Intégration de Fichiers"] = "Passerelle technique pour les fichiers externes (SINGA, Assurances).",

        // --- Gestionnaire Paie ---
        ["Gestionnaire Paie | Editions & Etats"] = "Bulletins de paie, documents archivés, fichiers de virement et comptabilité.",
        ["Gestionnaire Paie | Préparation & Calcul"] = "Lancement des calculs, gestion des périodes et saisies de temps/absences.",
        ["Gestionnaire Paie | Veille Légale"] = "Première validation et validation finale des nouvelles règles de veille légale et réglementaire.",

        // --- Correspondant RH ---
        ["Correspondant RH | Veille Légale"] = "Première validation et validation finale des nouvelles règles de veille légale et réglementaire.",

        // --- Portail Agent ---
        ["Portail Agent | Mes Bulletins"] = "Accès à l'historique et téléchargement des bulletins PDF.",
        ["Portail Agent | Mes Congés"] = "Soumission de demandes et suivi des soldes de congés.",
        ["Portail Agent | Mes Heures Supp"] = "Consultation et confirmation des heures déclarées.",
        ["Portail Agent | Mon Dossier"] = "Consultation de la fiche signalétique et profil personnel.",
        ["Portail Agent | Dashboard"] = "Tableau de bord personnel avec KPIs en temps réel."
    };

    public static void ApplyTags(OpenApiDocument swaggerDoc)
    {
        // On récupère tous les tags utilisés dans le document (ceux attachés aux opérations)
        var usedTags = swaggerDoc.Paths
            .SelectMany(p => p.Value.Operations)
            .SelectMany(o => o.Value.Tags)
            .Select(t => t.Name)
            .Distinct()
            .ToList();

        // On vide la liste actuelle pour la reconstruire dans l'ordre alphabétique strict
        swaggerDoc.Tags = new List<OpenApiTag>();

        // On fusionne les tags définis et les tags utilisés pour ne rien oublier
        // On ne garde que les tags qui sont effectivement utilisés dans ce document spécifique
        var allTagNames = TagDescriptions.Keys.Intersect(usedTags).OrderBy(t => t).ToList();
        
        // Si un tag est utilisé mais n'est pas dans notre dictionnaire de descriptions, on l'ajoute quand même
        var missingTags = usedTags.Except(allTagNames).OrderBy(t => t);
        allTagNames.AddRange(missingTags);

        foreach (var name in allTagNames)
        {
            var description = TagDescriptions.TryGetValue(name, out var desc) ? desc : null;
            swaggerDoc.Tags.Add(new OpenApiTag 
            { 
                Name = name, 
                Description = description 
            });
        }
    }
}
