
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CompraVenta.Api.Models;

[Table("usuario")]
public class Usuario
{
    [Key]
    [Column("run")]
    public string Run { get; set; } = string.Empty;

    [Column("nombre")]
    public string Nombre { get; set; } = string.Empty;

    [Column("clave")]
    public string Clave { get; set; } = string.Empty;

    [Column("correo")]
    public string Correo { get; set; } = string.Empty;

    [Column("fecha_nac")]
    public DateOnly FechaNac { get; set; }

    [Column("fecha_registro")]
    public DateOnly FechaRegistro { get; set; }

    [Column("estado_cuenta")]
    public string EstadoCuenta { get; set; } = "Activa";
}
