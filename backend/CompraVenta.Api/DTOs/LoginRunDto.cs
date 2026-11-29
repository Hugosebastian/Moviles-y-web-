using System.ComponentModel.DataAnnotations;

namespace CompraVenta.Api.DTOs;

public class LoginRunDto
{
    [Required(ErrorMessage = "El RUN es obligatorio.")]
    public string Run { get; set; } = string.Empty;

    [Required(ErrorMessage = "La contraseña es obligatoria.")]
    public string Contrasena { get; set; } = string.Empty;
}
