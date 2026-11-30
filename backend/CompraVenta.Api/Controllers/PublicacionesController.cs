using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using System.IdentityModel.Tokens.Jwt;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using NpgsqlTypes;

namespace CompraVenta.Api.Controllers;

[ApiController]
[Route("api/publicaciones")]
public class PublicacionesController : ControllerBase
{
    private readonly IConfiguration _config;
    public PublicacionesController(IConfiguration config)
    {
        _config = config;
    }

    // Usamos los nombres reales de CREATE_TABLE_BACKEND.sql.
    // No cambia tablas y solo muestra publicaciones visibles.
    private const string Consulta = """
        SELECT p.id_publicacion, p.titulo, p.descripcion, p.precio, p.tipo,
               p.estado, p.run_usuario, p.rut_empresa, e.nombre AS empresa_nombre,
               pr.stock, pr.disponibilidad, se.duracion,
               cat.nombre AS categoria
        FROM publicacion AS p
        LEFT JOIN empresa AS e ON e.rut = p.rut_empresa
        LEFT JOIN producto AS pr ON pr.id_publicacion = p.id_publicacion
        LEFT JOIN servicio AS se ON se.id_publicacion = p.id_publicacion
        LEFT JOIN estado_publicacion AS ep ON ep.id_publicacion = p.id_publicacion
        LEFT JOIN LATERAL (
            SELECT c.nombre
            FROM publicacion_categoria AS pc
            JOIN categoria AS c ON c.id_categoria = pc.id_categoria
            WHERE pc.id_publicacion = p.id_publicacion
            ORDER BY c.nombre
            LIMIT 1
        ) AS cat ON TRUE
        WHERE COALESCE(ep.visible, TRUE) = TRUE
        """;

    // GET /api/publicaciones: listar las publicaciones visibles desde PostgreSQL.
    // Permite filtrar por tipo mediante ?tipo=Producto o ?tipo=Servicio.
    [HttpGet]
    public async Task<IActionResult> Listar([FromQuery] string? tipo)
    {
        if (!string.IsNullOrWhiteSpace(tipo) &&
            !tipo.Equals("Producto", StringComparison.OrdinalIgnoreCase) &&
            !tipo.Equals("Servicio", StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new { success = false, message = "Tipo inválido.", data = (object?)null, errors = new[] { "Utiliza Producto o Servicio." } });
        }

        var sql = Consulta + (string.IsNullOrWhiteSpace(tipo) ? "" : " AND LOWER(p.tipo) = LOWER(@tipo)") + " ORDER BY p.id_publicacion DESC";
        var resultado = await Consultar(sql, tipo: tipo);
        return Ok(new { success = true, message = "Publicaciones obtenidas correctamente.", data = resultado, errors = (string[]?)null });
    }

    // GET /api/publicaciones/{id}: obtener una publicación visible mediante su ID.
    [HttpGet("{id:int}")]
    public async Task<IActionResult> Obtener(int id)
    {
        if (id <= 0)
            return BadRequest(new { success = false, message = "ID inválido.", data = (object?)null, errors = new[] { "El ID debe ser positivo." } });

        var resultado = await Consultar(Consulta + " AND p.id_publicacion = @id", id: id);
        if (resultado.Count == 0)
            return NotFound(new { success = false, message = "Publicación no encontrada.", data = (object?)null, errors = (string[]?)null });

        return Ok(new { success = true, message = "Publicación encontrada.", data = resultado[0], errors = (string[]?)null });
    }

    // POST /api/publicaciones: registrar un producto o servicio en PostgreSQL.
    // Requiere JWT y verifica que el usuario pertenezca a la empresa.
    [Authorize(Roles = "Emprendedor")]
    [HttpPost]
    public async Task<IActionResult> Crear([FromBody] CrearPublicacionDto datos)
            {
        var runAutenticado =
            User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value ??
            User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

        if (string.IsNullOrWhiteSpace(runAutenticado))
        {
            return Unauthorized(new
            {
                success = false,
                message = "No se pudo identificar al usuario.",
                data = (object?)null,
                errors = new[] { "Token sin identificación válida." }
            });
        }
        var tipo = datos.Tipo?.Trim();
        var titulo = datos.Titulo?.Trim();
        var run = runAutenticado.Trim();
        var empresa = datos.RutEmpresa?.Trim();
        if (string.IsNullOrWhiteSpace(titulo) || titulo.Length > 150 ||
            string.IsNullOrWhiteSpace(run) || string.IsNullOrWhiteSpace(empresa) ||
            datos.Precio is null || datos.Precio < 0 || datos.CategoriaId <= 0 ||
            (tipo != "Producto" && tipo != "Servicio") ||
            (tipo == "Producto" && (datos.Stock is null || datos.Stock < 0 || datos.Peso < 0)) ||
            (tipo == "Servicio" && (datos.Duracion < 0 || datos.EdadMinima < 0)))
            return BadRequest(new { success = false, message = "Datos de publicación inválidos.", data = (object?)null, errors = new[] { "Revisa título, tipo, precio, categoría y campos propios del producto/servicio." } });

        var cadena = _config.GetConnectionString("Default")
            ?? throw new InvalidOperationException("Falta ConnectionStrings:Default.");
        await using var conexion = new NpgsqlConnection(cadena);
        await conexion.OpenAsync();
        await using var transaccion = await conexion.BeginTransactionAsync();

        async Task<object?> Escalar(string sql, params NpgsqlParameter[] parametros)
        {
            await using var cmd = new NpgsqlCommand(sql, conexion, transaccion);
            cmd.Parameters.AddRange(parametros);
            return await cmd.ExecuteScalarAsync();
        }
        static NpgsqlParameter P(string nombre, object valor) => new(nombre, valor);

        // Verificar relaciones existentes; no permitir publicar para una empresa ajena.
        var relaciones = await Escalar("""
            SELECT EXISTS (
                SELECT 1 FROM usuario_forma_parte_empresa ufe
                JOIN usuario u ON u.run = ufe.run_usuario
                JOIN empresa e ON e.rut = ufe.rut_empresa
                JOIN categoria c ON c.id_categoria = @cat
                WHERE ufe.run_usuario = @run AND ufe.rut_empresa = @empresa
            )
            """, P("cat", datos.CategoriaId), P("run", run!), P("empresa", empresa!));
        if (relaciones is not true)
            return BadRequest(new { success = false, message = "Usuario, empresa o categoría inexistente o sin relación válida.", data = (object?)null, errors = (string[]?)null });

        // El SQL original usa INTEGER sin IDENTITY. Serializar la asignación de ID.
        await Escalar("SELECT pg_advisory_xact_lock(20261123, 1)");
        var nuevoId = Convert.ToInt32(await Escalar("SELECT COALESCE(MAX(id_publicacion), 0) + 1 FROM publicacion"));
        await Escalar("""
            INSERT INTO publicacion
            (id_publicacion, run_usuario, rut_empresa, titulo, precio, estado, caracteristicas, descripcion, tipo)
            VALUES (@id, @run, @empresa, @titulo, @precio, 'Activa', NULL, @descripcion, @tipo)
            RETURNING id_publicacion
            """, P("id", nuevoId), P("run", run!), P("empresa", empresa!),
                 P("titulo", titulo!), P("precio", datos.Precio.Value),
                 P("descripcion", (object?)datos.Descripcion?.Trim() ?? DBNull.Value), P("tipo", tipo!));

        if (tipo == "Producto")
            await Escalar("""
                INSERT INTO producto (id_publicacion, stock, peso, disponibilidad)
                VALUES (@id, @stock, @peso, @disp)
                RETURNING id_publicacion
                """, P("id", nuevoId), P("stock", datos.Stock!.Value),
                     P("peso", (object?)datos.Peso ?? DBNull.Value),
                     P("disp", datos.Stock > 0 ? "Disponible" : "Agotado"));
        else
            await Escalar("""
                INSERT INTO servicio (id_publicacion, duracion, edad_minima)
                VALUES (@id, @duracion, @edad)
                RETURNING id_publicacion
                """, P("id", nuevoId), P("duracion", (object?)datos.Duracion ?? DBNull.Value),
                     P("edad", datos.EdadMinima ?? 0));

        await Escalar("""
            INSERT INTO publicacion_categoria (id_publicacion, id_categoria)
            VALUES (@id, @cat) RETURNING id_publicacion
            """, P("id", nuevoId), P("cat", datos.CategoriaId));
        await Escalar("""
            INSERT INTO estado_publicacion (id_publicacion)
            VALUES (@id) RETURNING id_publicacion
            """, P("id", nuevoId));

        await transaccion.CommitAsync();
        return StatusCode(201, new { success = true, message = "Publicación creada correctamente.", data = new { id = nuevoId, titulo, tipo }, errors = (string[]?)null });
    }

    // Campos enviados por el formulario de edición de React.
    // No se permite modificar vendedor, empresa o tipo desde este endpoint.
    public sealed class EditarPublicacionDto
    {
        public string? Titulo { get; set; }
        public string? Descripcion { get; set; }
        public decimal? PrecioNum { get; set; }
        public decimal? Precio { get; set; }
        public int? Stock { get; set; }
        public string? Categoria { get; set; }
        public int? CategoriaId { get; set; }
    }

    // PATCH /api/publicaciones/{id}: actualizar los datos de una publicación.
    // Solo se permite modificar publicaciones propias.
    [Authorize(Roles = "Emprendedor")]
    [HttpPatch("{id:int}")]
    public async Task<IActionResult> Editar(int id, [FromBody] EditarPublicacionDto datos)
    {
        var run = RunAutenticado();
        if (run is null)
            return Unauthorized(RespuestaError("Token sin usuario válido."));
        if (id <= 0)
            return BadRequest(RespuestaError("ID inválido."));

        var titulo = datos.Titulo?.Trim();
        var categoriaNombre = datos.Categoria?.Trim();
        var precio = datos.PrecioNum ?? datos.Precio;
        if ((datos.Titulo is not null && (string.IsNullOrWhiteSpace(titulo) || titulo.Length > 150)) ||
            (precio.HasValue && precio.Value < 0) ||
            (datos.Stock.HasValue && datos.Stock.Value < 0) ||
            (datos.CategoriaId.HasValue && datos.CategoriaId.Value <= 0) ||
            (datos.Categoria is not null && string.IsNullOrWhiteSpace(categoriaNombre)))
            return BadRequest(RespuestaError("Título, precio, stock o categoría inválidos."));

        if (datos.Titulo is null && datos.Descripcion is null && !precio.HasValue &&
            !datos.Stock.HasValue && datos.Categoria is null && !datos.CategoriaId.HasValue)
            return BadRequest(RespuestaError("No se enviaron campos para actualizar."));

        await using var conexion = new NpgsqlConnection(_config.GetConnectionString("Default")
            ?? throw new InvalidOperationException("Falta ConnectionStrings:Default."));
        await conexion.OpenAsync();
        await using var tx = await conexion.BeginTransactionAsync();

        var tipo = await TipoPropio(conexion, tx, id, run);
        if (tipo is null)
            return NotFound(RespuestaError("Publicación no encontrada o sin permiso."));
        if (datos.Stock.HasValue && !tipo.Equals("Producto", StringComparison.OrdinalIgnoreCase))
            return BadRequest(RespuestaError("El stock solo corresponde a productos."));

        int? categoriaId = datos.CategoriaId;
        if (!string.IsNullOrWhiteSpace(categoriaNombre))
        {
            await using var buscarCategoria = new NpgsqlCommand(
                "SELECT id_categoria FROM categoria WHERE LOWER(nombre) = LOWER(@nombre) LIMIT 1", conexion, tx);
            buscarCategoria.Parameters.AddWithValue("nombre", categoriaNombre);
            var idEncontrado = await buscarCategoria.ExecuteScalarAsync();
            if (idEncontrado is null)
                return BadRequest(RespuestaError("La categoría indicada no existe."));
            categoriaId = Convert.ToInt32(idEncontrado);
        }
        if (categoriaId.HasValue)
        {
            await using var verificarCategoria = new NpgsqlCommand(
                "SELECT EXISTS (SELECT 1 FROM categoria WHERE id_categoria = @id)", conexion, tx);
            verificarCategoria.Parameters.AddWithValue("id", categoriaId.Value);
            if (await verificarCategoria.ExecuteScalarAsync() is not true)
                return BadRequest(RespuestaError("La categoría indicada no existe."));
        }

        await using (var actualizar = new NpgsqlCommand("""
            UPDATE publicacion SET
              titulo = COALESCE(@titulo, titulo),
              descripcion = CASE WHEN @cambiarDescripcion THEN @descripcion ELSE descripcion END,
              precio = COALESCE(@precio, precio)
            WHERE id_publicacion = @id
            """, conexion, tx))
        {
            actualizar.Parameters.AddWithValue("id", id);
            actualizar.Parameters.AddWithValue("titulo", (object?)titulo ?? DBNull.Value);
            actualizar.Parameters.AddWithValue("cambiarDescripcion", datos.Descripcion is not null);
            actualizar.Parameters.AddWithValue("descripcion", (object?)datos.Descripcion?.Trim() ?? DBNull.Value);
            actualizar.Parameters.AddWithValue("precio", (object?)precio ?? DBNull.Value);
            await actualizar.ExecuteNonQueryAsync();
        }

        if (datos.Stock.HasValue)
        {
            await using var actualizarStock = new NpgsqlCommand("""
                UPDATE producto SET stock = @stock,
                  disponibilidad = CASE WHEN @stock > 0 THEN 'Disponible' ELSE 'Agotado' END
                WHERE id_publicacion = @id
                """, conexion, tx);
            actualizarStock.Parameters.AddWithValue("id", id);
            actualizarStock.Parameters.AddWithValue("stock", datos.Stock.Value);
            await actualizarStock.ExecuteNonQueryAsync();
        }
        if (categoriaId.HasValue)
        {
            // El formulario usa una categoría principal por publicación.
            await using (var borrarCategorias = new NpgsqlCommand(
                "DELETE FROM publicacion_categoria WHERE id_publicacion = @id", conexion, tx))
            {
                borrarCategorias.Parameters.AddWithValue("id", id);
                await borrarCategorias.ExecuteNonQueryAsync();
            }
            await using var nuevaCategoria = new NpgsqlCommand("""
                INSERT INTO publicacion_categoria (id_publicacion, id_categoria)
                VALUES (@id, @cat)
                """, conexion, tx);
            nuevaCategoria.Parameters.AddWithValue("id", id);
            nuevaCategoria.Parameters.AddWithValue("cat", categoriaId.Value);
            await nuevaCategoria.ExecuteNonQueryAsync();
        }

        await tx.CommitAsync();
        var actualizada = await Consultar(Consulta + " AND p.id_publicacion = @id", id: id);
        return Ok(new
        {
            success = true, message = "Publicación actualizada correctamente.",
            data = actualizada.Count > 0 ? actualizada[0] : null, errors = (string[]?)null
        });
    }

    // DELETE /api/publicaciones/{id}: ocultar una publicación propia del catálogo.
    // Realiza una eliminación lógica para conservar el historial.
    [Authorize(Roles = "Emprendedor")]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Eliminar(int id)
    {
        var run = RunAutenticado();
        if (run is null)
            return Unauthorized(RespuestaError("Token sin usuario válido."));
        if (id <= 0)
            return BadRequest(RespuestaError("ID inválido."));

        await using var conexion = new NpgsqlConnection(_config.GetConnectionString("Default")
            ?? throw new InvalidOperationException("Falta ConnectionStrings:Default."));
        await conexion.OpenAsync();
        await using var tx = await conexion.BeginTransactionAsync();
        if (await TipoPropio(conexion, tx, id, run) is null)
            return NotFound(RespuestaError("Publicación no encontrada o sin permiso."));

        await using (var eliminar = new NpgsqlCommand("""
            INSERT INTO estado_publicacion (id_publicacion, visible)
            VALUES (@id, FALSE)
            ON CONFLICT (id_publicacion) DO UPDATE SET visible = FALSE
            """, conexion, tx))
        {
            eliminar.Parameters.AddWithValue("id", id);
            await eliminar.ExecuteNonQueryAsync();
        }
        await tx.CommitAsync();
        return Ok(new
        {
            success = true, message = "Publicación eliminada del catálogo.",
            data = new { id }, errors = (string[]?)null
        });
    }

    private string? RunAutenticado() =>
        User.FindFirst(ClaimTypes.NameIdentifier)?.Value ??
        User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value ??
        User.FindFirst("sub")?.Value;

    private static object RespuestaError(string mensaje) => new
    {
        success = false, message = mensaje, data = (object?)null, errors = (string[]?)null
    };

    // Bloquea la publicación mientras comprobamos propiedad y pertenencia a empresa.
    private static async Task<string?> TipoPropio(
        NpgsqlConnection conexion, NpgsqlTransaction tx, int id, string run)
    {
        await using var cmd = new NpgsqlCommand("""
            SELECT p.tipo
            FROM publicacion p
            JOIN usuario_forma_parte_empresa ufe
              ON ufe.rut_empresa = p.rut_empresa AND ufe.run_usuario = @run
            LEFT JOIN estado_publicacion ep ON ep.id_publicacion = p.id_publicacion
            WHERE p.id_publicacion = @id AND p.run_usuario = @run
              AND COALESCE(ep.visible, TRUE) = TRUE
            FOR UPDATE OF p
            """, conexion, tx);
        cmd.Parameters.AddWithValue("id", id);
        cmd.Parameters.AddWithValue("run", run);
        return await cmd.ExecuteScalarAsync() as string;
    }

    private async Task<List<object>> Consultar(string sql, string? tipo = null, int? id = null)
    {
        var cadena = _config.GetConnectionString("Default")
            ?? throw new InvalidOperationException("Falta ConnectionStrings:Default.");
        var publicaciones = new List<object>();
        await using var conexion = new NpgsqlConnection(cadena);
        await conexion.OpenAsync();
        await using var comando = new NpgsqlCommand(sql, conexion);
        if (!string.IsNullOrWhiteSpace(tipo))
            comando.Parameters.Add(new NpgsqlParameter("tipo", NpgsqlDbType.Text) { Value = tipo });
        if (id.HasValue)
            comando.Parameters.Add(new NpgsqlParameter("id", NpgsqlDbType.Integer) { Value = id.Value });

        await using var lector = await comando.ExecuteReaderAsync();
        while (await lector.ReadAsync())
        {
            publicaciones.Add(new
            {
                id = lector.GetInt32(0),
                titulo = lector.GetString(1),
                descripcion = lector.IsDBNull(2) ? null : lector.GetString(2),
                precioNum = lector.GetDecimal(3),
                tipo = lector.GetString(4).ToLowerInvariant(),
                estado = lector.GetString(5),
                vendedorRun = lector.GetString(6),
                empresaRut = lector.GetString(7),
                empresaNombre = lector.IsDBNull(8) ? null : lector.GetString(8),
                stock = lector.IsDBNull(9) ? (int?)null : lector.GetInt32(9),
                disponibilidad = lector.IsDBNull(10) ? null : lector.GetString(10),
                duracion = lector.IsDBNull(11) ? (int?)null : lector.GetInt32(11),
                categoria = lector.IsDBNull(12) ? null : lector.GetString(12)
            });
        }
        return publicaciones;
    }
}
