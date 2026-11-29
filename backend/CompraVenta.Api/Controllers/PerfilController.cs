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

    // El RUN se obtiene del token; el cliente no elige a quién consultar o editar.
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
            return BadRequest(new { success = false, message = "Nombre o correo inválidos.", data = (object?)null, errors = (string[]?)null });

        var repetido = await _context.Usuarios.AnyAsync(u => u.Run != run && u.Correo.ToLower() == correo);
        if (repetido)
            return Conflict(new { success = false, message = "El correo ya está registrado.", data = (object?)null, errors = (string[]?)null });

        usuario.Nombre = nombre;
        usuario.Correo = correo;
        await _context.SaveChangesAsync();
        return Ok(new { success = true, message = "Perfil actualizado correctamente.",
                        data = new { run = usuario.Run, nombreCompleto = usuario.Nombre, correo = usuario.Correo },
                        errors = (string[]?)null });
    }
}
