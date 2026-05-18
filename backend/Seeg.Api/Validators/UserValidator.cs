using FluentValidation;
using Seeg.Api.Models;

namespace Seeg.Api.Validators;

public class CreateUserValidator : AbstractValidator<CreateUserRequest>
{
    private static readonly string[] ValidStatuts = 
    { 
        "active", "suspended", "terminated",
        "actif", "période d'essai", "en congé", "suspendu", "licencié", "retraité", "à compléter" 
    };

    private static readonly string[] ValidGenres = { "M", "F" };

    private static readonly string[] ValidContrats = 
    { 
        "CDI", "CDD", "Stage", "Intérim", "Journalier" 
    };

    private static readonly string[] ValidModePaiement = 
    { 
        "VIREMENT", "CHEQUE", "ESPECES" 
    };

    public CreateUserValidator()
    {
        // ───── Tab 1 : Informations personnelles ─────
        RuleFor(x => x.Matricule)
            .NotEmpty().WithMessage("Le matricule est obligatoire.");
        RuleFor(x => x.Nom)
            .NotEmpty().WithMessage("Le nom est obligatoire.");
        RuleFor(x => x.Prenom)
            .NotEmpty().WithMessage("Le prénom est obligatoire.");
        RuleFor(x => x.DateNaissance)
            .NotEmpty().WithMessage("La date de naissance est obligatoire.");
        RuleFor(x => x.LieuNaissance)
            .NotEmpty().WithMessage("Le lieu de naissance est obligatoire.");
        RuleFor(x => x.Genre)
            .NotEmpty().WithMessage("Le genre est obligatoire.")
            .Must(g => ValidGenres.Contains(g))
            .WithMessage("Le genre doit être 'M' ou 'F'.");

        // ───── Tab 2 : Coordonnées ─────
        RuleFor(x => x.Adresse)
            .NotEmpty().WithMessage("L'adresse complète est obligatoire.");
        RuleFor(x => x.Telephone)
            .NotEmpty().WithMessage("Le téléphone portable est obligatoire.");
        RuleFor(x => x.Email)
            .EmailAddress().When(x => !string.IsNullOrEmpty(x.Email))
            .WithMessage("L'email professionnel doit être un format valide.");
        RuleFor(x => x.EmailPersonnel)
            .EmailAddress().When(x => !string.IsNullOrEmpty(x.EmailPersonnel))
            .WithMessage("L'email personnel doit être un format valide.");

        // ───── Tab 3 : Informations professionnelles ─────
        RuleFor(x => x.Poste)
            .NotEmpty().WithMessage("Le poste/fonction est obligatoire.");
        RuleFor(x => x.CategorieId)
            .GreaterThan(0).WithMessage("La catégorie est obligatoire.");
        RuleFor(x => x.AgenceId)
            .GreaterThan(0).WithMessage("L'agence/service est obligatoire.");
        RuleFor(x => x.DateEmbauche)
            .NotNull().WithMessage("La date d'embauche est obligatoire.");
        RuleFor(x => x.TypeContrat)
            .NotEmpty().WithMessage("Le type de contrat est obligatoire.")
            .Must(t => ValidContrats.Contains(t!))
            .When(x => !string.IsNullOrEmpty(x.TypeContrat))
            .WithMessage($"Le type de contrat doit être parmi : {string.Join(", ", ValidContrats)}.");

        // ───── Tab 4 : Paie & Administrative ─────
        RuleFor(x => x.SalaireBase)
            .GreaterThan(0).WithMessage("Le salaire de base doit être supérieur à 0.");
        RuleFor(x => x.NumeroCNSS)
            .NotEmpty().WithMessage("Le numéro CNSS est obligatoire.");
        RuleFor(x => x.NumeroCNAMGS)
            .NotEmpty().WithMessage("Le numéro CNAMGS est obligatoire.");
        RuleFor(x => x.Statut)
            .NotEmpty().WithMessage("Le statut est obligatoire.")
            .Must(s => ValidStatuts.Contains(s!.ToLower()))
            .When(x => !string.IsNullOrEmpty(x.Statut))
            .WithMessage($"Le statut doit être parmi : {string.Join(", ", ValidStatuts)}.");

        // ───── Tab 5 : Informations bancaires ─────
        RuleFor(x => x.RIB)
            .NotEmpty().WithMessage("Le RIB/IBAN est obligatoire.");

        // ───── Tab 6 : Accès système ─────
        // Role est optionnel — un rôle par défaut sera attribué si non spécifié
    }
}
