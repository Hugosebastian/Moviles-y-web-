using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace CompraVenta.Api.Controllers;

[ApiController]
[Route("api/admin/usuarios")]
[Authorize(Roles = "Administrador")]
public sealed class AdminUsuariosController : ControllerBase
{
    private readonly IConfiguration _config;

    public AdminUsuariosController(IConfiguration config) => _config = config;

    public sealed class CambiarEstadoUsuarioDto
    {
        public string? Estado { get; set; }
    }

    // PATCH /api/admin/usuarios/{run}/estado: bloquear o reactivar
    // una cuenta de usuario, verificando los permisos del administrador.
    [HttpPatch("{run}/estado")]
    public async Task<IActionResult> CambiarEstado(string run, [FromBody] CambiarEstadoUsuarioDto datos)
    {
        var runAdmin = User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value
            ?? User.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? User.FindFirst("sub")?.Value;

        if (string.IsNullOrWhiteSpace(runAdmin))
            return Unauthorized(new { success = false, message = "Token sin usuario.", data = (object?)null, errors = (string[]?)null });

        var estado = datos.Estado?.Trim();
        if (estado is not ("Activa" or "Bloqueada"))
            return BadRequest(new { success = false, message = "Estado inválido. Usa Activa o Bloqueada.", data = (object?)null, errors = (string[]?)null });

        run = run.Trim().Replace(".", "").ToUpperInvariant();
        if (string.IsNullOrWhiteSpace(run))
            return BadRequest(new { success = false, message = "RUN inválido.", data = (object?)null, errors = (string[]?)null });

        if (string.Equals(run, runAdmin, StringComparison.OrdinalIgnoreCase))
            return BadRequest(new { success = false, message = "No puedes bloquear ni cambiar el estado de tu propia cuenta desde este panel.", data = (object?)null, errors = (string[]?)null });

        var cadena = _config.GetConnectionString("Default")
            ?? throw new InvalidOperationException("Falta ConnectionStrings:Default.");

        await using var conexion = new NpgsqlConnection(cadena);
        await conexion.OpenAsync();
        await using var tx = await conexion.BeginTransactionAsync();

        // Revocaciones del rol o bloqueos del admin tienen efecto inmediato aquí.
        await using (var permiso = new NpgsqlCommand("""
            SELECT EXISTS (
              SELECT 1 FROM usuario u
              JOIN usuario_rol ur ON ur.run_usuario = u.run
              JOIN rol r ON r.id_rol = ur.id_rol
              WHERE u.run = @admin AND u.estado_cuenta = 'Activa'
                AND r.nombre = 'Administrador'
            )
            """, conexion, tx))
        {
            permiso.Parameters.AddWithValue("admin", runAdmin);
            if (await permiso.ExecuteScalarAsync() is not true)
                return StatusCode(403, new { success = false, message = "No tienes permiso de administrador activo.", data = (object?)null, errors = (string[]?)null });
        }

        await using var comando = new NpgsqlCommand("""
            UPDATE usuario
            SET estado_cuenta = @estado
            WHERE run = @run
            RETURNING run
            """, conexion, tx);
        comando.Parameters.AddWithValue("estado", estado);
        comando.Parameters.AddWithValue("run", run);
        var modificado = await comando.ExecuteScalarAsync();
        if (modificado is null)
            return NotFound(new { success = false, message = "Usuario no encontrado.", data = (object?)null, errors = (string[]?)null });

        await tx.CommitAsync();
        return Ok(new
        {
            success = true,
            message = estado == "Bloqueada" ? "Usuario bloqueado correctamente." : "Usuario reactivado correctamente.",
            data = new { run, estadoCuenta = estado },
            errors = (string[]?)null
        });
    }
}
