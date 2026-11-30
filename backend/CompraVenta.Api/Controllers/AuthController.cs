using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using CompraVenta.Api.Data;
using CompraVenta.Api.DTOs;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Npgsql;

namespace CompraVenta.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly IConfiguration _config;

    public AuthController(AppDbContext context, IConfiguration config)
    {
        _context = context;
        _config = config;
    }

    // POST /api/auth/login: validar las credenciales del usuario,
    // consultar sus roles en PostgreSQL y generar un token JWT.
    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRunDto datos)
    {
        var run = datos.Run.Trim().Replace(".", "").ToUpperInvariant();
        var usuario = await _context.Usuarios.AsNoTracking()
            .FirstOrDefaultAsync(u => u.Run == run);

        bool valida = false;
        if (usuario is not null)
        {
            try { valida = BCrypt.Net.BCrypt.Verify(datos.Contrasena, usuario.Clave); }
            catch (BCrypt.Net.SaltParseException) { valida = false; }
        }
        if (!valida)
            return Unauthorized(new { success = false, message = "RUN o contraseña incorrectos.", data = (object?)null, errors = (string[]?)null });
	if (usuario!.EstadoCuenta == "Bloqueada")
{
    return StatusCode(403, new
    {
        success = false,
        message = "Tu cuenta está bloqueada. Contacta al administrador.",
        data = (object?)null,
        errors = (string[]?)null
    });
}
        // Los permisos se consultan en PostgreSQL, no se aceptan desde React.
        var cadena = _config.GetConnectionString("Default")
            ?? throw new InvalidOperationException("Falta ConnectionStrings:Default.");
        var roles = new List<string>();
        await using (var conexion = new NpgsqlConnection(cadena))
        {
            await conexion.OpenAsync();
            await using var cmd = new NpgsqlCommand("""
                SELECT DISTINCT r.nombre
                FROM usuario_rol ur
                JOIN rol r ON r.id_rol = ur.id_rol
                WHERE ur.run_usuario = @run
                """, conexion);
            cmd.Parameters.AddWithValue("run", usuario!.Run);
            await using var lector = await cmd.ExecuteReaderAsync();
            while (await lector.ReadAsync())
                roles.Add(lector.GetString(0));
        }

        var esAdmin = roles.Any(r => r.Equals("Administrador", StringComparison.OrdinalIgnoreCase));
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, usuario!.Run),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString("N"))
        };
        // Program.cs usa la configuración predeterminada de RoleClaimType (ClaimTypes.Role).
        // Esto permite usar [Authorize(Roles = "Administrador")] en endpoints administrativos.
        // Incorporar todos los roles registrados en PostgreSQL al JWT.
        // Los roles se obtienen desde la base de datos, no desde React.
        foreach (var rol in roles)
        {
            claims.Add(new Claim(ClaimTypes.Role, rol));
        }

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_config["Jwt:Key"]!));
        var credenciales = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var expiracion = DateTime.UtcNow.AddHours(2);
        var token = new JwtSecurityToken(
            issuer: "CompraVenta.Api",
            audience: "CompraVenta.Frontend",
            claims: claims,
            expires: expiracion,
            signingCredentials: credenciales);

        return Ok(new
        {
            success = true,
            message = "Inicio de sesión exitoso.",
            data = new
            {
                token = new JwtSecurityTokenHandler().WriteToken(token),
                tipoToken = "Bearer",
                expiraUtc = expiracion,
                usuario = new
                {
                    run = usuario.Run,
                    nombreCompleto = usuario.Nombre,
                    correo = usuario.Correo,
                    tipoPerfil = esAdmin ? new[] { "Administrador" } : Array.Empty<string>(),
                    estadoAdmin = esAdmin ? "Aprobado" : null
                }
            },
            errors = (string[]?)null
        });
    }
}
