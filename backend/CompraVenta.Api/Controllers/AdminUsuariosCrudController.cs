using System.ComponentModel.DataAnnotations;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using CompraVenta.Api.Data;
using CompraVenta.Api.DTOs;
using CompraVenta.Api.Models;
using CompraVenta.Api.Validaciones;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace CompraVenta.Api.Controllers;

[ApiController]
[Route("api/admin/usuarios")]
[Authorize(Roles = "Administrador")]
public class AdminUsuariosCrudController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IConfiguration _config;

    public AdminUsuariosCrudController(
        AppDbContext db, IConfiguration config)
    {
        _db = db;
        _config = config;
    }

    public class EditarUsuarioAdminDto
    {
        [Required]
        [StringLength(100, MinimumLength = 2)]
        public string NombreCompleto { get; set; } = "";

        [Required]
        [EmailAddress]
        public string Correo { get; set; } = "";
    }

    private static string NormalizarRun(string run) =>
        run.Trim().Replace(".", "").ToUpperInvariant();

    private string? RunAdmin() =>
        User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value ??
        User.FindFirst(ClaimTypes.NameIdentifier)?.Value ??
        User.FindFirst("sub")?.Value;

    // POST /api/admin/usuarios: crear un usuario desde el panel
    // administrativo, validando RUN, correo y contraseña.
    [HttpPost]
    public async Task<IActionResult> Crear(
        [FromBody] UsuarioRegistroDto datos)
    {
        if (!ValidadorRun.EsValido(datos.Run))
            return BadRequest(new {
                success = false,
                message = "RUN inválido."
            });

        if (!datos.FechaNacimiento.HasValue ||
            datos.FechaNacimiento.Value > DateOnly.FromDateTime(DateTime.Today) ||
            datos.FechaNacimiento.Value < new DateOnly(1940, 1, 1))
            return BadRequest(new {
                success = false,
                message = "Fecha de nacimiento inválida."
            });

        var run = NormalizarRun(datos.Run);
        var correo = datos.Correo.Trim().ToLowerInvariant();

        if (await _db.Usuarios.AnyAsync(u =>
            u.Run == run || u.Correo.ToLower() == correo))
            return Conflict(new {
                success = false,
                message = "RUN o correo ya registrado."
            });

        var usuario = new Usuario
        {
            Run = run,
            Nombre = datos.NombreCompleto.Trim(),
            Correo = correo,
            Clave = BCrypt.Net.BCrypt.HashPassword(datos.Clave),
            FechaNac = datos.FechaNacimiento.Value,
            FechaRegistro = DateOnly.FromDateTime(DateTime.Today),
            EstadoCuenta = "Activa"
        };

        _db.Usuarios.Add(usuario);
        await _db.SaveChangesAsync();

        return StatusCode(201, new {
            success = true,
            message = "Usuario creado por administrador.",
            data = new {
                run = usuario.Run,
                nombreCompleto = usuario.Nombre,
                correo = usuario.Correo
            },
            errors = (string[]?)null
        });
    }

    // GET /api/admin/usuarios/{run}: consultar los datos
    // de un usuario registrado, sin mostrar su contraseña.
    [HttpGet("{run}")]
    public async Task<IActionResult> Consultar(string run)
    {
        run = NormalizarRun(run);

        var usuario = await _db.Usuarios
            .AsNoTracking()
            .Where(u => u.Run == run)
            .Select(u => new {
                run = u.Run,
                nombreCompleto = u.Nombre,
                correo = u.Correo,
                fechaNacimiento = u.FechaNac,
                estadoCuenta = u.EstadoCuenta
            })
            .FirstOrDefaultAsync();

        if (usuario is null)
            return NotFound(new {
                success = false,
                message = "Usuario no encontrado."
            });

        return Ok(new {
            success = true,
            message = "Usuario obtenido correctamente.",
            data = usuario,
            errors = (string[]?)null
        });
    }

    // PUT /api/admin/usuarios/{run}: actualizar nombre
    // y correo de un usuario desde administración.
    [HttpPut("{run}")]
    public async Task<IActionResult> Actualizar(
        string run, [FromBody] EditarUsuarioAdminDto datos)
    {
        run = NormalizarRun(run);

        var usuario = await _db.Usuarios
            .FirstOrDefaultAsync(u => u.Run == run);

        if (usuario is null)
            return NotFound(new {
                success = false,
                message = "Usuario no encontrado."
            });

        var correo = datos.Correo.Trim().ToLowerInvariant();

        if (await _db.Usuarios.AnyAsync(u =>
            u.Run != run && u.Correo.ToLower() == correo))
            return Conflict(new {
                success = false,
                message = "El correo ya está registrado."
            });

        usuario.Nombre = datos.NombreCompleto.Trim();
        usuario.Correo = correo;

        await _db.SaveChangesAsync();

        return Ok(new {
            success = true,
            message = "Usuario actualizado correctamente.",
            data = new {
                run = usuario.Run,
                nombreCompleto = usuario.Nombre,
                correo = usuario.Correo
            },
            errors = (string[]?)null
        });
    }

    // DELETE /api/admin/usuarios/{run}: eliminar físicamente
    // una cuenta sin actividad relacionada, evitando la pérdida
    // accidental de compras, publicaciones u otros registros.
    [HttpDelete("{run}")]
    public async Task<IActionResult> Eliminar(string run)
    {
        run = NormalizarRun(run);
        var admin = RunAdmin();

        if (string.IsNullOrWhiteSpace(admin))
            return Unauthorized();

        if (run == NormalizarRun(admin))
            return BadRequest(new {
                success = false,
                message = "No puedes eliminar tu propia cuenta."
            });

        var cadena = _config.GetConnectionString("Default")
            ?? throw new InvalidOperationException(
                "Falta ConnectionStrings:Default.");

        await using var conexion = new NpgsqlConnection(cadena);
        await conexion.OpenAsync();
        await using var tx = await conexion.BeginTransactionAsync();

        await using (var buscar = new NpgsqlCommand(
            "SELECT run FROM usuario WHERE run = @run FOR UPDATE",
            conexion, tx))
        {
            buscar.Parameters.AddWithValue("run", run);

            if (await buscar.ExecuteScalarAsync() is null)
                return NotFound(new {
                    success = false,
                    message = "Usuario no encontrado."
                });
        }

        // No permitir eliminar otras cuentas administradoras.
        await using (var revisarRol = new NpgsqlCommand("""
            SELECT EXISTS (
                SELECT 1
                FROM usuario_rol ur
                JOIN rol r ON r.id_rol = ur.id_rol
                WHERE ur.run_usuario = @run
                  AND r.nombre = 'Administrador'
            )
            """, conexion, tx))
        {
            revisarRol.Parameters.AddWithValue("run", run);

            if (await revisarRol.ExecuteScalarAsync() is true)
                return Conflict(new {
                    success = false,
                    message = "No se permite eliminar otra cuenta administradora."
                });
        }

        // usuario_rol se omite de esta revisión porque solo
        // representa la asignación de roles del usuario.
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

            await using var cmd = new NpgsqlCommand(sql, conexion, tx);
            cmd.Parameters.AddWithValue("run", run);

            if (await cmd.ExecuteScalarAsync() is true)
                return Conflict(new {
                    success = false,
                    message = "El usuario tiene registros relacionados y no puede eliminarse.",
                    errors = new[] {
                        "La cuenta posee actividad que debe conservarse."
                    }
                });
        }

        try
        {
            await using var eliminar = new NpgsqlCommand(
                "DELETE FROM usuario WHERE run = @run RETURNING run",
                conexion, tx);

            eliminar.Parameters.AddWithValue("run", run);

            var eliminado = await eliminar.ExecuteScalarAsync();

            if (eliminado is null)
                return NotFound(new {
                    success = false,
                    message = "Usuario no encontrado."
                });

            await tx.CommitAsync();

            return Ok(new {
                success = true,
                message = "Usuario eliminado permanentemente.",
                data = new { run },
                errors = (string[]?)null
            });
        }
        catch (PostgresException ex) when (ex.SqlState == "23503")
        {
            return Conflict(new {
                success = false,
                message = "No se puede eliminar por relaciones pendientes."
            });
        }
    }
}
