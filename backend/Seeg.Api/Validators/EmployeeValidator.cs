using FluentValidation;
using Seeg.Api.Models;

namespace Seeg.Api.Validators;

public class CreateRhEmployeeValidator : AbstractValidator<CreateRhEmployeeRequest>
{
    public CreateRhEmployeeValidator()
    {
        // 1. Identité
        RuleFor(x => x.Nom)
            .NotEmpty().WithMessage("Le nom est obligatoire (*).");

        // Prenom est optionnel

        RuleFor(x => x.DateNaissance)
            .Must(date => !date.HasValue || date.Value.Year <= DateTime.Now.Year - 10)
            .WithMessage("L'employé doit avoir au moins 10 ans.");

        // 2. Coordonnées
        // Note: L'email SEEG est attribué à l'intégration par le SIRH, pas à la création.

        RuleFor(x => x.EmailPersonnel)
            .NotEmpty().WithMessage("L'email personnel est obligatoire (*).")
            .EmailAddress().WithMessage("Format d'email personnel invalide.");

        RuleFor(x => x.Telephone)
            .NotEmpty().WithMessage("Le numéro de téléphone est obligatoire (*).")
            .Matches(@"^[0-9]+$").WithMessage("Le numéro de téléphone ne doit contenir que des chiffres.");

        RuleFor(x => x.TelephoneFixe)
            .Matches(@"^[0-9]+$").When(x => !string.IsNullOrEmpty(x.TelephoneFixe))
            .WithMessage("Le numéro de téléphone fixe ne doit contenir que des chiffres.");

        RuleFor(x => x.ContactUrgence)
            .Matches(@"^[0-9]+$").When(x => !string.IsNullOrEmpty(x.ContactUrgence))
            .WithMessage("Le contact d'urgence ne doit contenir que des chiffres.");

        RuleFor(x => x.Adresse)
            .NotEmpty().WithMessage("L'adresse est obligatoire (*).");

        RuleFor(x => x.Ville)
            .NotEmpty().WithMessage("La ville est obligatoire (*).");

        // 3. Emploi
        RuleFor(x => x.Poste)
            .NotEmpty().WithMessage("Le poste est obligatoire (*).");

        RuleFor(x => x.CategorieId)
            .GreaterThan(0).WithMessage("La catégorie conventionnelle est obligatoire (*).");

        RuleFor(x => x.AgenceId)
            .GreaterThan(0).WithMessage("L'unité de travail / Agence est obligatoire (*).");

        RuleFor(x => x.DirectionId)
            .GreaterThan(0).WithMessage("La direction est obligatoire (*).");

        RuleFor(x => x.DateEmbauche)
            .NotEmpty().WithMessage("La date d'embauche est obligatoire (*).");

        RuleFor(x => x.TypeContrat)
            .NotEmpty().WithMessage("Le type de contrat est obligatoire (*).");

        RuleFor(x => x.SalaireBase)
            .GreaterThan(0).WithMessage("Le salaire de base doit être supérieur à 0 (*).");

        RuleFor(x => x.ModePaiement)
            .NotEmpty().WithMessage("Le mode de paiement est obligatoire (*).");

        // 4. Divers
        RuleFor(x => x.SituationMatrimoniale)
            .NotEmpty().WithMessage("La situation matrimoniale est obligatoire (*).")
            .Must(s => new[] { "Célibataire", "Fiancé(e)", "Marié(e)", "Divorcé(e)", "Veuf(ve)" }.Contains(s))
            .WithMessage("Situation matrimoniale invalide.");

        RuleFor(x => x.ManagerId)
            .GreaterThan(0).WithMessage("L'ID du Manager est obligatoire (*).");

        RuleFor(x => x.NumeroCNSSEmployeur)
            .NotEmpty().WithMessage("Le numéro CNSS Employeur est obligatoire (*).");
    }
}
