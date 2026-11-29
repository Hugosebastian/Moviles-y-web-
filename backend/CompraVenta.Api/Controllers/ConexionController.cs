
using CompraVenta.Api.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CompraVenta.Api.Controllers;

[ApiController]
[Route("api/conexion")]
public class ConexionController : ControllerBase
{
    private readonly AppDbContext _context;

    public ConexionController(AppDbContext context)
    {
        _context = context;
    }

    // GET /api/conexion: verificar que la API puede conectarse a PostgreSQL.
    [HttpGet]
    public async Task<IActionResult> VerificarConexion()
    {
        bool conectado = await _context.Database.CanConnectAsync();

        if (conectado)
        {
            return Ok(new
            {
                success = true,
                message = "Conexión a PostgreSQL exitosa.",
                data = new { conectado = true },
                errors = (string[]?)null
            });
        }

        return StatusCode(503, new
        {
            success = false,
            message = "No se pudo conectar a PostgreSQL.",
            data = (object?)null,
            errors = (string[]?)null
        });
    }
}
