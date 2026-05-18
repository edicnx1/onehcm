namespace Seeg.Api.Models;

public record ReferenceDto(long Id, string Code, string Label);

/// <summary>Corps de requête pour la création d'un poste (l'id est généré par la base).</summary>
public record CreateJobRequest(string Code, string Label);
