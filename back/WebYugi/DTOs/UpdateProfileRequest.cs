namespace WebYugi.DTOs;

public sealed record UpdateProfileRequest(string Name, string Email, string? Senha, string? SenhaAtual = null);
