using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace CompraVenta.Api.Controllers;

[ApiController]
[Route("api/admin/publicaciones")]
[Authorize(Roles = "Administrador")]
public class AdminPublicacionesCrudController : ControllerBase
{
    private readonly IConfiguration _config;

    public AdminPublicacionesCrudController(IConfiguration config)
    {
        _config = config;
    }

    public sealed class CrearPublicacionAdminDto
    {
        public string? RunUsuario { get; set; }
        public string? RutEmpresa { get; set; }
        public string? Titulo { get; set; }
        public string? Descripcion { get; set; }
        public decimal? Precio { get; set; }
        public string? Tipo { get; set; }
        public int CategoriaId { get; set; }
        public int? Stock { get; set; }
        public int? Peso { get; set; }
        public int? Duracion { get; set; }
        public int? EdadMinima { get; set; }
    }

    private string? RunAdmin() =>
        User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value ??
        User.FindFirst(ClaimTypes.NameIdentifier)?.Value ??
        User.FindFirst("sub")?.Value;

    private async Task<bool> EsAdminActivo(NpgsqlConnection conexion)
    {
        var run = RunAdmin();
        if (string.IsNullOrWhiteSpace(run))
            return false;

        await using var cmd = new NpgsqlCommand("""
            SELECT EXISTS (
                SELECT 1
                FROM usuario u
                JOIN usuario_rol ur ON ur.run_usuario = u.run
                JOIN rol r ON r.id_rol = ur.id_rol
                WHERE u.run = @run
                  AND u.estado_cuenta = 'Activa'
                  AND r.nombre = 'Administrador'
            )
            """, conexion);

        cmd.Parameters.AddWithValue("run", run);
        return await cmd.ExecuteScalarAsync() is true;
    }

    // POST /api/admin/publicaciones: crear una publicación desde
    // administración, verificando usuario, empresa y categoría.
    [HttpPost]
    public async Task<IActionResult> Crear(
        [FromBody] CrearPublicacionAdminDto datos)
    {
        var run = datos.RunUsuario?.Trim()
            .Replace(".", "").ToUpperInvariant();

        var empresa = datos.RutEmpresa?.Trim()
            .Replace(".", "").ToUpperInvariant();

        var titulo = datos.Titulo?.Trim();
        var tipo = datos.Tipo?.Trim();

        if (string.IsNullOrWhiteSpace(run) ||
            string.IsNullOrWhiteSpace(empresa) ||
            string.IsNullOrWhiteSpace(titulo) ||
            titulo.Length > 150 ||
            datos.Precio is null or < 0 ||
            datos.CategoriaId <= 0 ||
            tipo is not ("Producto" or "Servicio") ||
            (tipo == "Producto" &&
                (datos.Stock is null or < 0 ||
                 datos.Peso < 0)) ||
            (tipo == "Servicio" &&
                (datos.Duracion < 0 ||
                 datos.EdadMinima < 0)))
        {
            return BadRequest(new {
                success = false,
                message = "Datos de publicación inválidos."
            });
        }

        var cadena = _config.GetConnectionString("Default")
            ?? throw new InvalidOperationException(
                "Falta ConnectionStrings:Default.");

        await using var conexion = new NpgsqlConnection(cadena);
        await conexion.OpenAsync();

        if (!await EsAdminActivo(conexion))
            return StatusCode(403, new {
                success = false,
                message = "No tienes permiso de administrador activo."
            });

        await using var tx = await conexion.BeginTransactionAsync();

        async Task<object?> Escalar(
            string sql, params NpgsqlParameter[] parametros)
        {
            await using var cmd =
                new NpgsqlCommand(sql, conexion, tx);
            cmd.Parameters.AddRange(parametros);
            return await cmd.ExecuteScalarAsync();
        }

        static NpgsqlParameter P(string nombre, object? valor)
            => new(nombre, valor ?? DBNull.Value);

        var relacion = await Escalar("""
            SELECT EXISTS (
                SELECT 1
                FROM usuario_forma_parte_empresa ufe
                JOIN usuario u ON u.run = ufe.run_usuario
                JOIN empresa e ON e.rut = ufe.rut_empresa
                JOIN categoria c ON c.id_categoria = @cat
                WHERE ufe.run_usuario = @run
                  AND ufe.rut_empresa = @empresa
                  AND u.estado_cuenta = 'Activa'
            )
            """,
            P("cat", datos.CategoriaId),
            P("run", run),
            P("empresa", empresa));

        if (relacion is not true)
            return BadRequest(new {
                success = false,
                message = "El usuario, empresa o categoría no existe, o no tienen una relación válida."
            });

        // Evitar IDs duplicados en tablas INTEGER sin IDENTITY.
        await Escalar(
            "SELECT pg_advisory_xact_lock(20261123, 1)");

        var id = Convert.ToInt32(await Escalar(
            "SELECT COALESCE(MAX(id_publicacion), 0) + 1 FROM publicacion"));

        await Escalar("""
            INSERT INTO publicacion
            (id_publicacion, run_usuario, rut_empresa,
             titulo, precio, estado, caracteristicas,
             descripcion, tipo)
            VALUES
            (@id, @run, @empresa, @titulo, @precio,
             'Activa', NULL, @descripcion, @tipo)
            RETURNING id_publicacion
            """,
            P("id", id),
            P("run", run),
            P("empresa", empresa),
            P("titulo", titulo),
            P("precio", datos.Precio),
            P("descripcion", datos.Descripcion?.Trim()),
            P("tipo", tipo));

        if (tipo == "Producto")
        {
            await Escalar("""
                INSERT INTO producto
                (id_publicacion, stock, peso, disponibilidad)
                VALUES (@id, @stock, @peso, @disp)
                RETURNING id_publicacion
                """,
                P("id", id),
                P("stock", datos.Stock),
                P("peso", datos.Peso),
                P("disp",
                    datos.Stock > 0 ? "Disponible" : "Agotado"));
        }
        else
        {
            await Escalar("""
                INSERT INTO servicio
                (id_publicacion, duracion, edad_minima)
                VALUES (@id, @duracion, @edad)
                RETURNING id_publicacion
                """,
                P("id", id),
                P("duracion", datos.Duracion),
                P("edad", datos.EdadMinima ?? 0));
        }

        await Escalar("""
            INSERT INTO publicacion_categoria
            (id_publicacion, id_categoria)
            VALUES (@id, @cat)
            RETURNING id_publicacion
            """,
            P("id", id),
            P("cat", datos.CategoriaId));

        await Escalar("""
            INSERT INTO estado_publicacion (id_publicacion)
            VALUES (@id)
            RETURNING id_publicacion
            """,
            P("id", id));

        await tx.CommitAsync();

        return StatusCode(201, new {
            success = true,
            message = "Publicación creada por administrador.",
            data = new {
                id,
                titulo,
                tipo,
                runUsuario = run,
                rutEmpresa = empresa
            },
            errors = (string[]?)null
        });
    }

    // GET /api/admin/publicaciones/{id}: consultar una publicación
    // desde administración, incluyendo las retiradas del catálogo.
    [HttpGet("{id:int}")]
    public async Task<IActionResult> Consultar(int id)
    {
        if (id <= 0)
            return BadRequest(new {
                success = false,
                message = "ID inválido."
            });

        var cadena = _config.GetConnectionString("Default")
            ?? throw new InvalidOperationException(
                "Falta ConnectionStrings:Default.");

        await using var conexion = new NpgsqlConnection(cadena);
        await conexion.OpenAsync();

        if (!await EsAdminActivo(conexion))
            return StatusCode(403, new {
                success = false,
                message = "No tienes permiso de administrador activo."
            });

        await using var cmd = new NpgsqlCommand("""
            SELECT p.id_publicacion,
                   p.titulo,
                   p.descripcion,
                   p.precio,
                   p.tipo,
                   p.estado,
                   p.run_usuario,
                   p.rut_empresa,
                   pr.stock,
                   (SELECT pc.id_categoria
                    FROM publicacion_categoria pc
                    WHERE pc.id_publicacion = p.id_publicacion
                    LIMIT 1) AS categoria_id,
                   ep.visible
            FROM publicacion p
            LEFT JOIN producto pr
                   ON pr.id_publicacion = p.id_publicacion
            LEFT JOIN estado_publicacion ep
                   ON ep.id_publicacion = p.id_publicacion
            WHERE p.id_publicacion = @id
            """, conexion);

        cmd.Parameters.AddWithValue("id", id);

        await using var lector = await cmd.ExecuteReaderAsync();

        if (!await lector.ReadAsync())
            return NotFound(new {
                success = false,
                message = "Publicación no encontrada."
            });

        var publicacion = new {
            id = lector.GetInt32(0),
            titulo = lector.GetString(1),
            descripcion = lector.IsDBNull(2)
                ? null : lector.GetString(2),
            precio = lector.GetDecimal(3),
            tipo = lector.GetString(4),
            estado = lector.GetString(5),
            runUsuario = lector.GetString(6),
            rutEmpresa = lector.GetString(7),
            stock = lector.IsDBNull(8)
                ? (int?)null : lector.GetInt32(8),
            categoriaId = lector.IsDBNull(9)
                ? (int?)null : lector.GetInt32(9),
            visible = lector.IsDBNull(10)
                ? (bool?)null : lector.GetBoolean(10)
        };

        return Ok(new {
            success = true,
            message = "Publicación obtenida correctamente.",
            data = publicacion,
            errors = (string[]?)null
        });
    }
}
