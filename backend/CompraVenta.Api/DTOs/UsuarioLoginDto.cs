
using System.ComponentModel.DataAnnotations;

namespace CompraVenta.Api.DTOs;

public class UsuarioLoginDto
{
    [Required(ErrorMessage = "El correo es obligatorio.")]
    [EmailAddress(ErrorMessage = "El correo no es válido.")]
    public string Correo { get; set; } = string.Empty;

    [Required(ErrorMessage = "La contraseña es obligatoria.")]
    public string Clave { get; set; } = string.Empty;
}
