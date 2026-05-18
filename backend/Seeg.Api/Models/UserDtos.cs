using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Http;

namespace Seeg.Api.Models;

/// <summary>
/// Payload complet pour la création d'un utilisateur/employé (Structure multi-onglets).
/// </summary>
public record CreateUserRequest(
    // ──────────────────────────────────────────────
    // Champs OBLIGATOIRES (selon develop et métier)
    // ──────────────────────────────────────────────
    string Matricule,                     
    string Nom,                           
    string Prenom,                        
    DateOnly DateNaissance,               
    string Email,                         
    string Poste,                         
    int CategorieId,                      
    int AgenceId,                         
    DateOnly DateEmbauche,                
    string TypeContrat,                   
    decimal SalaireBase,                  
    string ModePaiement,                  
    string Role,

    // ──────────────────────────────────────────────
    // Champs OPTIONNELS (SIRH et Compléments)
    // ──────────────────────────────────────────────
    string? LieuNaissance = null,         
    string? Genre = null,                 
    string? Nationalite = null,           
    string? SituationMatrimoniale = null,  
    int NbEnfants = 0,                    
    string? EmailPersonnel = null,        
    string? Telephone = null,             
    string? TelephoneFixe = null,         
    string? Adresse = null,               
    string? Ville = null,                 
    string? ContactUrgence = null,        
    int? DirectionId = null,              
    long? ManagerId = null,               
    string? NumeroCNSS = null,            
    string? NumeroCNSSEmployeur = null,   
    string? NumeroIFU = null,             
    string? NumeroCNAMGS = null,          
    string? Statut = null,                
    string? RIB = null,                   
    string? IBAN = null,                  
    string? Banque = null,                
    string? MotDePasseTemporaire = null,  
    string? PhotoProfileUrl = null,
    bool TempPassword = true
);

public record UpdateProfileRequest(
    string? Telephone, 
    string? Adresse, 
    string? Ville,
    string? SituationMatrimoniale,
    int? NbEnfants,
    string? ContactUrgence,
    IFormFile? Photo = null
);

public record UserSummaryDto(
    long Id,
    string Matricule,
    string Nom,
    string Prenom,
    string Email,
    string Role,
    string Status,
    DateTime CreatedAt
);

public record UserDetailDto(
    long Id,
    string Matricule,
    string Nom,
    string Prenom,
    DateOnly DateNaissance,
    string Email,
    string Poste,
    int CategorieId,
    int AgenceId,
    DateOnly DateEmbauche,
    string TypeContrat,
    decimal SalaireBase,
    string ModePaiement,
    string Role,
    string Status,
    // Optionnels
    string? LieuNaissance = null,
    string? Nationalite = null,
    string? SituationMatrimoniale = null,
    int NbEnfants = 0,
    string? ContactUrgence = null,
    string? PhotoProfileUrl = null,
    string? EmailPersonnel = null,
    string? Telephone = null,
    string? TelephoneFixe = null,
    string? Adresse = null,
    string? Ville = null,
    int? DirectionId = null,
    long? ManagerId = null,
    string? NumeroCNSS = null,
    string? NumeroCNSSEmployeur = null,
    string? NumeroIFU = null,
    string? NumeroCNAMGS = null,
    string? Statut = null,
    string? RIB = null,
    string? IBAN = null,
    string? Banque = null,
    string? Genre = null,
    [property: JsonPropertyName("college")] string? College = null,
    [property: JsonPropertyName("echelon")] int? Echelon = null
);

/// <summary>
/// Payload utilisé par le Correspondant RH pour créer un nouvel employé.
/// Les champs marqués d'un astérisque (*) sont obligatoires.
/// </summary>
/// <param name="Nom">Nom de famille (Obligatoire, sera sauvegardé en MAJUSCULES) *</param>
/// <param name="Prenom">Prénom(s) (Optionnel, sera formaté avec une majuscule au début de chaque mot)</param>
/// <param name="DateNaissance">Date de naissance (Optionnel, doit avoir au moins 10 ans d'écart avec l'année actuelle)</param>
/// <param name="Poste">Poste / Fonction (Obligatoire, doit exister dans le référentiel) *</param>
/// <param name="CategorieId">ID de la catégorie conventionnelle (Obligatoire) *</param>
/// <param name="AgenceId">ID de l'unité de travail / Agence (Obligatoire) *</param>
/// <param name="DirectionId">ID de la direction (Obligatoire) *</param>
/// <param name="DateEmbauche">Date d'embauche effective (Obligatoire) *</param>
/// <param name="TypeContrat">Type de contrat (Obligatoire, ex: CDI, CDD, Stage) *</param>
/// <param name="SalaireBase">Salaire de base mensuel (Obligatoire, doit être > 0) *</param>
/// <param name="ModePaiement">Mode de paiement (Obligatoire, ex: VIREMENT, CHEQUE) *</param>
/// <param name="LieuNaissance">Lieu de naissance (Optionnel, sera sauvegardé en MAJUSCULES)</param>
/// <param name="Genre">Genre (Obligatoire, valeurs: Homme, Femme, Autre) *</param>
/// <param name="Nationalite">Nationalité (Obligatoire, code ISO ou libellé pays) *</param>
/// <param name="SituationMatrimoniale">Situation matrimoniale (Obligatoire, valeurs: Fiancé(e), Marié(e), divorcé(e), Veuf(ve)) *</param>
/// <param name="NbEnfants">Nombre d'enfants à charge (Optionnel)</param>
/// <param name="EmailPersonnel">Email personnel (Obligatoire, format email valide) *</param>
/// <param name="Telephone">Numéro de téléphone mobile (Obligatoire, format numérique) *</param>
/// <param name="TelephoneFixe">Numéro de téléphone fixe (Optionnel, format numérique)</param>
/// <param name="Adresse">Adresse de résidence (Obligatoire) *</param>
/// <param name="Ville">Ville de résidence (Obligatoire, sera sauvegardé en MAJUSCULES) *</param>
/// <param name="ContactUrgence">Contact en cas d'urgence (Optionnel, format numérique)</param>
/// <param name="ManagerId">ID du Manager (Obligatoire, doit être un Chef de Secteur) *</param>
/// <param name="NumeroCNSS">Numéro CNSS (Optionnel)</param>
/// <param name="NumeroCNSSEmployeur">Numéro CNSS Employeur (Obligatoire) *</param>
/// <param name="NumeroIFU">Numéro IFU (Optionnel)</param>
/// <param name="NumeroCNAMGS">Numéro CNAMGS (Optionnel)</param>
/// <param name="RIB">Relevé d'Identité Bancaire (Optionnel)</param>
/// <param name="IBAN">Numéro IBAN (Optionnel)</param>
/// <param name="Banque">Nom de la banque (Optionnel, sera sauvegardé en MAJUSCULES)</param>
/// <param name="PhotoProfileUrl">URL de la photo de profil (Optionnel)</param>
/// <param name="Echelon">Échelon de l'employé (Obligatoire, entre 1 et 14) *</param>
public record CreateRhEmployeeRequest(
    [property: JsonPropertyName("nom")] string Nom,
    [property: JsonPropertyName("prenom")] string? Prenom = null,
    [property: JsonPropertyName("date_naissance")] DateOnly? DateNaissance = null,
    [property: JsonPropertyName("poste")] string Poste = "",
    [property: JsonPropertyName("categorie_id")] int CategorieId = 0,
    [property: JsonPropertyName("agence_id")] int AgenceId = 0,
    [property: JsonPropertyName("direction_id")] long DirectionId = 0,
    [property: JsonPropertyName("date_embauche")] DateOnly DateEmbauche = default,
    [property: JsonPropertyName("type_contrat")] string TypeContrat = "",
    [property: JsonPropertyName("salaire_base")] decimal SalaireBase = 0,
    [property: JsonPropertyName("mode_paiement")] string ModePaiement = "",
    [property: JsonPropertyName("lieu_naissance")] string? LieuNaissance = null,
    [property: JsonPropertyName("genre")] string Genre = "Autre",
    [property: JsonPropertyName("nationalite")] string Nationalite = "GA",
    [property: JsonPropertyName("situation_matrimoniale")] string SituationMatrimoniale = "Célibataire",
    [property: JsonPropertyName("nb_enfants")] int NbEnfants = 0,
    [property: JsonPropertyName("email_personnel")] string EmailPersonnel = "",
    [property: JsonPropertyName("telephone")] string? Telephone = null,
    [property: JsonPropertyName("telephone_fixe")] string? TelephoneFixe = null,
    [property: JsonPropertyName("adresse")] string Adresse = "",
    [property: JsonPropertyName("ville")] string Ville = "",
    [property: JsonPropertyName("contact_urgence")] string? ContactUrgence = null,
    [property: JsonPropertyName("manager_id")] long ManagerId = 0,
    [property: JsonPropertyName("numero_cnss")] string? NumeroCNSS = null,
    [property: JsonPropertyName("numero_cnss_employeur")] string NumeroCNSSEmployeur = "",
    [property: JsonPropertyName("numero_ifu")] string? NumeroIFU = null,
    [property: JsonPropertyName("numero_cnamgs")] string? NumeroCNAMGS = null,
    [property: JsonPropertyName("rib")] string? RIB = null,
    [property: JsonPropertyName("iban")] string? IBAN = null,
    [property: JsonPropertyName("banque")] string? Banque = null,
    [property: JsonPropertyName("photo_profile_url")] string? PhotoProfileUrl = null,
    [property: JsonPropertyName("echelon")] int Echelon = 0
);
