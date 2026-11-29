using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace CompraVenta.Api.Controllers;

[ApiController]
[Route("api/categorias")]
public class CategoriasController : ControllerBase
{
    private readonly IConfiguration _config;

    public CategoriasController(IConfiguration config) => _config = config;

    // GET /api/categorias: obtener las categorías registradas en PostgreSQL.
    [HttpGet]
    public async Task<IActionResult> Listar()
    {
        var cadena = _config.GetConnectionString("Default");
        if (string.IsNullOrWhiteSpace(cadena))
            return StatusCode(500, new { success = false, message = "Falta configurar PostgreSQL.", data = (object?)null, errors = (string[]?)null });

        var categorias = new List<object>();
        await using var conexion = new NpgsqlConnection(cadena);
        await conexion.OpenAsync();
        await using var comando = new NpgsqlCommand("SELECT id_categoria, nombre, descripcion, id_categoria_padre FROM categoria ORDER BY nombre", conexion);
        await using var lector = await comando.ExecuteReaderAsync();
        while (await lector.ReadAsync())
        {
            categorias.Add(new
            {
                id = lector.GetInt32(0),
                nombre = lector.GetString(1),
                descripcion = lector.IsDBNull(2) ? null : lector.GetString(2),
                categoriaPadreId = lector.IsDBNull(3) ? (int?)null : lector.GetInt32(3)
            });
        }
        return Ok(new { success = true, message = "Categorías obtenidas correctamente.", data = categorias, errors = (string[]?)null });
    }
}
