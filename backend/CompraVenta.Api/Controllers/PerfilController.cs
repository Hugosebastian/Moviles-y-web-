using Npgsql;
using System.IdentityModel.Tokens.Jwt;
using CompraVenta.Api.Data;
using CompraVenta.Api.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CompraVenta.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/perfil")]
public class PerfilController : ControllerBase
{
    private readonly AppDbContext _context;
    public PerfilController(AppDbContext context) => _context = context;

    // El RUN se obtiene del token; el cliente no elige a quiÃ©n consultar o editar.
    private string? RunAutenticado() => User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value;

    // GET /api/perfil: obtener los datos del perfil del usuario autenticado mediante JWT.
    [HttpGet]
    public async Task<IActionResult> MiPerfil()
    {
        var run = RunAutenticado();
        if (string.IsNullOrEmpty(run)) return Unauthorized();
        var usuario = await _context.Usuarios.AsNoTracking()
            .Where(u => u.Run == run)
            .Select(u => new { run = u.Run, nombreCompleto = u.Nombre, correo = u.Correo,
                               fechaNacimiento = u.FechaNac, fechaRegistro = u.FechaRegistro })
            .FirstOrDefaultAsync();
        if (usuario is null)
            return NotFound(new { success = false, message = "Usuario no encontrado.", data = (object?)null, errors = (string[]?)null });
        return Ok(new { success = true, message = "Perfil obtenido correctamente.", data = usuario, errors = (string[]?)null });
    }

    // PUT /api/perfil: actualizar el nombre completo y correo del usuario autenticado en PostgreSQL.
    [HttpPut]
    public async Task<IActionResult> Actualizar([FromBody] ActualizarPerfilDto datos)
    {
        var run = RunAutenticado();
        if (string.IsNullOrEmpty(run)) return Unauthorized();
        var usuario = await _context.Usuarios.FirstOrDefaultAsync(u => u.Run == run);
        if (usuario is null)
            return NotFound(new { success = false, message = "Usuario no encontrado.", data = (object?)null, errors = (string[]?)null });

        var nombre = datos.NombreCompleto.Trim();
        var correo = datos.Correo.Trim().ToLowerInvariant();
        if (nombre.Length < 2 || nombre.Length > 100 || string.IsNullOrWhiteSpace(correo))
            return BadRequest(new { success = false, message = "Nombre o correo invÃ¡lidos.", data = (object?)null, errors = (string[]?)null });

        var repetido = await _context.Usuarios.AnyAsync(u => u.Run != run && u.Correo.ToLower() == correo);
        if (repetido)
            return Conflict(new { success = false, message = "El correo ya estÃ¡ registrado.", data = (object?)null, errors = (string[]?)null });

        usuario.Nombre = nombre;
        usuario.Correo = correo;
        await _context.SaveChangesAsync();
        return Ok(new { success = true, message = "Perfil actualizado correctamente.",
                        data = new { run = usuario.Run, nombreCompleto = usuario.Nombre, correo = usuario.Correo },
                        errors = (string[]?)null });
    }

    // DELETE /api/perfil: eliminar físicamente la cuenta del usuario autenticado.
    // Impide eliminar cuentas con actividad relacionada para evitar pérdida de datos.
    [HttpDelete]
    public async Task<IActionResult> EliminarMiCuenta()
    {
        var run = RunAutenticado();

        if (string.IsNullOrWhiteSpace(run))
            return Unauthorized();

        var cadena = _context.Database.GetConnectionString();

        if (string.IsNullOrWhiteSpace(cadena))
            return StatusCode(500, new
            {
                success = false,
                message = "No se encontró la conexión a PostgreSQL."
            });

        await using var conexion = new NpgsqlConnection(cadena);
        await conexion.OpenAsync();

        await using var tx = await conexion.BeginTransactionAsync();

        // Bloquear la fila mientras se revisan sus relaciones.
        await using (var buscar = new NpgsqlCommand(
            "SELECT run FROM usuario WHERE run = @run FOR UPDATE",
            conexion, tx))
        {
            buscar.Parameters.AddWithValue("run", run);

            if (await buscar.ExecuteScalarAsync() is null)
                return NotFound(new
                {
                    success = false,
                    message = "Usuario no encontrado."
                });
        }

        // Relaciones que no deben eliminarse automáticamente.
        // usuario_rol se excluye porque solo contiene la asignación de roles
        // y PostgreSQL la elimina mediante ON DELETE CASCADE.
        var relaciones = new (string tabla, string columna)[]
        {
            ("consulta", "run_usuario"),
            ("cotizacion", "run_usuario"),
            ("descuento_usuario", "run_usuario"),
            ("direccion_recibe_usuario", "run_usuario"),
            ("escribe", "run_usuario"),
            ("gestionar", "run_usuario"),
            ("hacer", "run_usuario"),
            ("medio_pago_registra_usuario", "run_usuario"),
            ("mensaje", "run_cliente"),
            ("mensaje", "run_emprendedor"),
            ("perfil_comercial", "run_usuario"),
            ("publicacion", "run_usuario"),
            ("resena", "run_usuario"),
            ("usuario_busca_publicacion", "run_usuario"),
            ("usuario_forma_parte_empresa", "run_usuario"),
            ("usuario_telefono", "run_usuario")
        };

        foreach (var relacion in relaciones)
        {
            var sql = $"SELECT EXISTS (SELECT 1 FROM {relacion.tabla} WHERE {relacion.columna} = @run)";

            await using var comprobar = new NpgsqlCommand(sql, conexion, tx);
            comprobar.Parameters.AddWithValue("run", run);

            if (await comprobar.ExecuteScalarAsync() is true)
                return Conflict(new
                {
                    success = false,
                    message = "No se puede eliminar la cuenta porque tiene información relacionada.",
                    data = (object?)null,
                    errors = new[] { "Existen registros asociados que deben conservarse." }
                });
        }

        // DELETE físico: elimina el registro de la tabla usuario.
        // PostgreSQL eliminará la relación usuario_rol mediante CASCADE.
        try
        {
            await using var eliminar = new NpgsqlCommand(
                "DELETE FROM usuario WHERE run = @run RETURNING run",
                conexion, tx);

            eliminar.Parameters.AddWithValue("run", run);

            var eliminado = await eliminar.ExecuteScalarAsync();

            if (eliminado is null)
                return NotFound(new
                {
                    success = false,
                    message = "Usuario no encontrado."
                });

            await tx.CommitAsync();

            return Ok(new
            {
                success = true,
                message = "Cuenta eliminada permanentemente.",
                data = new { run },
                errors = (string[]?)null
            });
        }
        catch (PostgresException ex) when (ex.SqlState == "23503")
        {
            return Conflict(new
            {
                success = false,
                message = "No se puede eliminar la cuenta porque tiene relaciones pendientes.",
                data = (object?)null,
                errors = (string[]?)null
            });
        }
    }
}
