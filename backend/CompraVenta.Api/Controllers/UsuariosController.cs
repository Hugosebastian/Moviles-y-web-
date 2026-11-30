
using CompraVenta.Api.Data;
using CompraVenta.Api.DTOs;
using CompraVenta.Api.Models;
using CompraVenta.Api.Validaciones;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CompraVenta.Api.Controllers;

[ApiController]
[Route("api/usuarios")]
public class UsuariosController : ControllerBase
{
    private readonly AppDbContext _context;

    public UsuariosController(AppDbContext context)
    {
        _context = context;
    }

    // ========================================
    // 1. GET /api/usuarios: consultar los usuarios registrados en PostgreSQL.
    // ========================================
    [HttpGet]
    [Authorize(Roles = "Administrador")]
    public async Task<IActionResult> ObtenerUsuarios()
    {
        var usuarios = await _context.Usuarios
            .AsNoTracking()
            .Select(u => new
            {
                run = u.Run,
                nombre = u.Nombre,
                correo = u.Correo,
                fechaNacimiento = u.FechaNac
            })
            .ToListAsync();

        return Ok(new
        {
            success = true,
            message = "Usuarios obtenidos correctamente.",
            data = usuarios,
            errors = (string[]?)null
        });
    }

    // ========================================
    // 2. POST /api/usuarios: validar los datos y registrar un usuario en PostgreSQL.
    // ========================================
    [HttpPost]
    public async Task<IActionResult> RegistrarUsuario(
        [FromBody] UsuarioRegistroDto datos)
    {
        // Validar el RUN chileno
        if (!ValidadorRun.EsValido(datos.Run))
        {
            return BadRequest(new
            {
                success = false,
                message = "El RUN ingresado no es válido.",
                data = (object?)null,
                errors = new[]
                {
                    "El dígito verificador del RUN es incorrecto."
                }
            });
        }

        // Validar fecha de nacimiento
        if (!datos.FechaNacimiento.HasValue ||
            datos.FechaNacimiento.Value > DateOnly.FromDateTime(DateTime.Today) ||
            datos.FechaNacimiento.Value < new DateOnly(1940, 1, 1))
        {
            return BadRequest(new
            {
                success = false,
                message = "Fecha de nacimiento inválida.",
                data = (object?)null,
                errors = new[]
                {
                    "La fecha de nacimiento está fuera del rango permitido."
                }
            });
        }

        // Normalizar datos antes de consultar
        string run = datos.Run.Trim()
            .Replace(".", "")
            .ToUpperInvariant();

        string correo = datos.Correo.Trim();

        // Verificar si el RUN o correo ya existen
        bool existe = await _context.Usuarios.AnyAsync(
            u => u.Run == run || u.Correo == correo);

        if (existe)
        {
            return Conflict(new
            {
                success = false,
                message = "El RUN o correo ya está registrado.",
                data = (object?)null,
                errors = new[]
                {
                    "Ya existe un usuario con esos datos."
                }
            });
        }

        // Crear usuario y proteger la contraseña
        var usuario = new Usuario
        {
            Run = run,
            Nombre = datos.NombreCompleto.Trim(),
            Correo = correo,
            Clave = BCrypt.Net.BCrypt.HashPassword(datos.Clave),
            FechaNac = datos.FechaNacimiento.Value,
            FechaRegistro = DateOnly.FromDateTime(DateTime.Today)
        };

        // Guardar en PostgreSQL
        // Crear el usuario y asignar el rol Cliente
        // dentro de una misma transacción.
        await using (var tx = await _context.Database.BeginTransactionAsync())
        {
            _context.Usuarios.Add(usuario);
            await _context.SaveChangesAsync();

            await _context.Database.ExecuteSqlInterpolatedAsync($"""
                INSERT INTO usuario_rol (run_usuario, id_rol)
                VALUES ({usuario.Run}, 2)
                ON CONFLICT (run_usuario, id_rol) DO NOTHING
                """);

            await tx.CommitAsync();
        }

        return StatusCode(201, new
        {
            success = true,
            message = "Usuario registrado correctamente.",
            data = new
            {
                run = usuario.Run,
                nombre = usuario.Nombre,
                correo = usuario.Correo
            },
            errors = (string[]?)null
        });
    }
}
