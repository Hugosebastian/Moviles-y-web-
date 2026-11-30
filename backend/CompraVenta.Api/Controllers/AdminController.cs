using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace CompraVenta.Api.Controllers;

[ApiController]
[Route("api/admin")]
[Authorize(Roles = "Administrador")]
public sealed class AdminController : ControllerBase
{
    private readonly IConfiguration _config;

    public AdminController(IConfiguration config) => _config = config;

    // GET /api/admin/resumen: consultar usuarios, empresas y publicaciones
    // para mostrar la información del panel de administración.
    [HttpGet("resumen")]
    public async Task<IActionResult> Resumen()
    {
        // Comprobar nuevamente el rol en PostgreSQL: revocar el rol tiene efecto
        // inmediato, aun si el JWT anterior no ha expirado.
        var run = User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value
                  ?? User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                  ?? User.FindFirst("sub")?.Value;
        if (string.IsNullOrWhiteSpace(run))
            return Unauthorized(new { success = false, message = "Token sin usuario.", data = (object?)null, errors = (string[]?)null });

        var cadena = _config.GetConnectionString("Default")
            ?? throw new InvalidOperationException("Falta ConnectionStrings:Default.");
        await using var conexion = new NpgsqlConnection(cadena);
        await conexion.OpenAsync();

        await using (var permiso = new NpgsqlCommand("""
            SELECT EXISTS (
                SELECT 1 FROM usuario_rol ur
                JOIN rol r ON r.id_rol = ur.id_rol
                WHERE ur.run_usuario = @run AND r.nombre = 'Administrador'
            )
            """, conexion))
        {
            permiso.Parameters.AddWithValue("run", run);
            if (await permiso.ExecuteScalarAsync() is not true)
                return StatusCode(403, new { success = false, message = "No tienes permiso de administrador.", data = (object?)null, errors = (string[]?)null });
        }

        var usuarios = new List<object>();
        await using (var comando = new NpgsqlCommand("""
            SELECT u.run, u.nombre, u.correo,
                   COALESCE(STRING_AGG(DISTINCT r.nombre, '|' ORDER BY r.nombre), '') AS roles, u.estado_cuenta
            FROM usuario u
            LEFT JOIN usuario_rol ur ON ur.run_usuario = u.run
            LEFT JOIN rol r ON r.id_rol = ur.id_rol
            GROUP BY u.run, u.nombre, u.correo, u.estado_cuenta
            ORDER BY u.nombre, u.run
            """, conexion))
        await using (var lector = await comando.ExecuteReaderAsync())
        {
            while (await lector.ReadAsync())
            {
                var roles = lector.GetString(3).Split('|', StringSplitOptions.RemoveEmptyEntries);
                var admin = roles.Contains("Administrador", StringComparer.OrdinalIgnoreCase);
                usuarios.Add(new
                {
                    id = lector.GetString(0),
                    run = lector.GetString(0),
                    nombreCompleto = lector.GetString(1),
                    correo = lector.GetString(2),
                    tipoPerfil = roles,
                    estadoAdmin = admin ? "Aprobado" : (string?)null,
                    // Obtener el estado real de la cuenta desde PostgreSQL.
                    estadoCuenta = lector.GetString(4)
                });
            }
        }

        var empresas = new List<object>();
        await using (var comando = new NpgsqlCommand("""
            SELECT e.rut, e.nombre, e.correo, e.giro,
                   (SELECT ufe.run_usuario
                    FROM usuario_forma_parte_empresa ufe
                    WHERE ufe.rut_empresa = e.rut
                    ORDER BY ufe.run_usuario LIMIT 1) AS run_usuario
            FROM empresa e
            ORDER BY e.nombre, e.rut
            """, conexion))
        await using (var lector = await comando.ExecuteReaderAsync())
        {
            while (await lector.ReadAsync())
                empresas.Add(new
                {
                    id = lector.GetString(0),
                    rut = lector.GetString(0),
                    runEmpresa = lector.GetString(0),
                    nombre = lector.GetString(1),
                    nombreEmpresa = lector.GetString(1),
                    correo = lector.GetString(2),
                    giro = lector.GetString(3),
                    propietarioRun = lector.IsDBNull(4) ? null : lector.GetString(4)
                });
        }

        var publicaciones = new List<object>();
        await using (var comando = new NpgsqlCommand("""
            SELECT p.id_publicacion, p.titulo, p.descripcion, p.precio, p.tipo,
                   p.estado, p.run_usuario, p.rut_empresa, e.nombre,
                   pr.stock, se.duracion,
                   (SELECT c.nombre FROM publicacion_categoria pc
                    JOIN categoria c ON c.id_categoria = pc.id_categoria
                    WHERE pc.id_publicacion = p.id_publicacion
                    ORDER BY c.nombre LIMIT 1) AS categoria
            FROM publicacion p
            LEFT JOIN empresa e ON e.rut = p.rut_empresa
            LEFT JOIN producto pr ON pr.id_publicacion = p.id_publicacion
            LEFT JOIN servicio se ON se.id_publicacion = p.id_publicacion
            LEFT JOIN estado_publicacion ep ON ep.id_publicacion = p.id_publicacion
            WHERE COALESCE(ep.visible, TRUE)
            ORDER BY p.id_publicacion DESC
            """, conexion))
        await using (var lector = await comando.ExecuteReaderAsync())
        {
            while (await lector.ReadAsync())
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
                    duracion = lector.IsDBNull(10) ? (int?)null : lector.GetInt32(10),
                    categoria = lector.IsDBNull(11) ? null : lector.GetString(11)
                });
        }

        return Ok(new
        {
            success = true,
            message = "Resumen de administración obtenido correctamente.",
            data = new { usuarios, empresas, publicaciones },
            errors = (string[]?)null
        });
    }


    // Acciones administrativas: se valida el rol tanto en JWT como en PostgreSQL.
    private async Task<bool> EsAdministradorActual(NpgsqlConnection conexion)
    {
        var run = User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value
                  ?? User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                  ?? User.FindFirst("sub")?.Value;
        if (string.IsNullOrWhiteSpace(run)) return false;

        await using var cmd = new NpgsqlCommand("""
            SELECT EXISTS (
                SELECT 1 FROM usuario_rol ur
                JOIN rol r ON r.id_rol = ur.id_rol
                WHERE ur.run_usuario = @run AND r.nombre = 'Administrador'
            )
            """, conexion);
        cmd.Parameters.AddWithValue("run", run);
        return await cmd.ExecuteScalarAsync() is true;
    }

    public sealed class EditarPublicacionAdminDto
    {
        public string? Tipo { get; set; }
        public string? Titulo { get; set; }
        public string? Categoria { get; set; }
        public decimal? PrecioNum { get; set; }
        public int? Stock { get; set; }
    }

    // PATCH /api/admin/publicaciones/{id}: actualizar título, categoría,
    // precio y stock cuando corresponda a un producto.
    [HttpPatch("publicaciones/{id:int}")]
    public async Task<IActionResult> EditarPublicacion(int id, [FromBody] EditarPublicacionAdminDto datos)
    {
        if (id <= 0 || string.IsNullOrWhiteSpace(datos.Titulo) || datos.Titulo.Trim().Length > 150 ||
            string.IsNullOrWhiteSpace(datos.Categoria) || datos.PrecioNum is null or < 0 ||
            datos.Stock is null or < 0)
            return BadRequest(new { success = false, message = "Título, categoría, precio o stock inválidos.", data = (object?)null, errors = (string[]?)null });

        var cadena = _config.GetConnectionString("Default")
            ?? throw new InvalidOperationException("Falta ConnectionStrings:Default.");
        await using var conexion = new NpgsqlConnection(cadena);
        await conexion.OpenAsync();
        if (!await EsAdministradorActual(conexion))
            return StatusCode(403, new { success = false, message = "No tienes permiso de administrador.", data = (object?)null, errors = (string[]?)null });

        await using var tx = await conexion.BeginTransactionAsync();
        string? tipoActual;
        await using (var cmd = new NpgsqlCommand("SELECT tipo FROM publicacion WHERE id_publicacion = @id FOR UPDATE", conexion, tx))
        {
            cmd.Parameters.AddWithValue("id", id);
            tipoActual = (await cmd.ExecuteScalarAsync()) as string;
        }
        if (tipoActual is null)
            return NotFound(new { success = false, message = "Publicación no encontrada.", data = (object?)null, errors = (string[]?)null });

        if (!string.IsNullOrWhiteSpace(datos.Tipo) && !tipoActual.Equals(datos.Tipo, StringComparison.OrdinalIgnoreCase))
            return BadRequest(new { success = false, message = "No se puede cambiar el tipo de una publicación.", data = (object?)null, errors = (string[]?)null });

        int? categoriaId;
        await using (var cmd = new NpgsqlCommand("SELECT id_categoria FROM categoria WHERE LOWER(nombre) = LOWER(@nombre) ORDER BY id_categoria LIMIT 1", conexion, tx))
        {
            cmd.Parameters.AddWithValue("nombre", datos.Categoria.Trim());
            var valor = await cmd.ExecuteScalarAsync();
            categoriaId = valor is null ? null : Convert.ToInt32(valor);
        }
        if (categoriaId is null)
            return BadRequest(new { success = false, message = "La categoría indicada no existe.", data = (object?)null, errors = (string[]?)null });

        await using (var cmd = new NpgsqlCommand("UPDATE publicacion SET titulo=@titulo, precio=@precio WHERE id_publicacion=@id", conexion, tx))
        {
            cmd.Parameters.AddWithValue("id", id);
            cmd.Parameters.AddWithValue("titulo", datos.Titulo.Trim());
            cmd.Parameters.AddWithValue("precio", datos.PrecioNum.Value);
            await cmd.ExecuteNonQueryAsync();
        }

        if (tipoActual.Equals("Producto", StringComparison.OrdinalIgnoreCase))
        {
            await using var cmd = new NpgsqlCommand("""
                UPDATE producto SET stock=@stock,
                    disponibilidad=CASE WHEN @stock > 0 THEN 'Disponible' ELSE 'Agotado' END
                WHERE id_publicacion=@id
                """, conexion, tx);
            cmd.Parameters.AddWithValue("id", id);
            cmd.Parameters.AddWithValue("stock", datos.Stock.Value);
            if (await cmd.ExecuteNonQueryAsync() != 1)
                return StatusCode(409, new { success = false, message = "El producto no tiene registro de stock.", data = (object?)null, errors = (string[]?)null });
        }
        // Servicio no tiene columna stock: se conserva su duración y edad mínima.

        await using (var cmd = new NpgsqlCommand("DELETE FROM publicacion_categoria WHERE id_publicacion=@id", conexion, tx))
        {
            cmd.Parameters.AddWithValue("id", id);
            await cmd.ExecuteNonQueryAsync();
        }
        await using (var cmd = new NpgsqlCommand("INSERT INTO publicacion_categoria (id_publicacion, id_categoria) VALUES (@id, @categoria)", conexion, tx))
        {
            cmd.Parameters.AddWithValue("id", id);
            cmd.Parameters.AddWithValue("categoria", categoriaId.Value);
            await cmd.ExecuteNonQueryAsync();
        }
        await tx.CommitAsync();
        return Ok(new { success = true, message = "Publicación actualizada correctamente.", data = new { id }, errors = (string[]?)null });
    }
    // DELETE /api/admin/publicaciones/{id}: eliminar físicamente una
    // publicación sin compras, historial ni relaciones protegidas.
    [HttpDelete("publicaciones/{id:int}")]
    public async Task<IActionResult> EliminarPublicacion(int id)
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

        if (!await EsAdministradorActual(conexion))
            return StatusCode(403, new {
                success = false,
                message = "No tienes permiso de administrador."
            });

        await using var tx = await conexion.BeginTransactionAsync();

        // Bloquear el registro mientras se comprueban sus relaciones.
        await using (var comprobar = new NpgsqlCommand("""
            SELECT id_publicacion
            FROM publicacion
            WHERE id_publicacion = @id
            FOR UPDATE
            """, conexion, tx))
        {
            comprobar.Parameters.AddWithValue("id", id);

            if (await comprobar.ExecuteScalarAsync() is null)
                return NotFound(new {
                    success = false,
                    message = "Publicación no encontrada."
                });
        }

        // Tablas con información que no debemos borrar accidentalmente.
        string[] tablasProtegidas =
        {
            "consulta",
            "cotizacion_refiere_publicacion",
            "detallecompra",
            "hacer",
            "reparacion_usa_publicacion",
            "resena",
            "publicacion_oferta",
            "usuario_busca_publicacion"
        };

        foreach (var tabla in tablasProtegidas)
        {
            await using var comprobar = new NpgsqlCommand(
                $"SELECT EXISTS (SELECT 1 FROM {tabla} WHERE id_publicacion = @id)",
                conexion, tx);

            comprobar.Parameters.AddWithValue("id", id);

            if (await comprobar.ExecuteScalarAsync() is true)
                return Conflict(new {
                    success = false,
                    message = $"No se puede eliminar físicamente: existen registros asociados en {tabla}."
                });
        }

        try
        {
            // DELETE físico: PostgreSQL elimina los registros técnicos
            // dependientes configurados con ON DELETE CASCADE.
            await using var eliminar = new NpgsqlCommand("""
                DELETE FROM publicacion
                WHERE id_publicacion = @id
                """, conexion, tx);

            eliminar.Parameters.AddWithValue("id", id);

            var filasEliminadas = await eliminar.ExecuteNonQueryAsync();

            await tx.CommitAsync();

            return Ok(new {
                success = true,
                message = "Publicación eliminada físicamente.",
                data = new { id, filasEliminadas },
                errors = (string[]?)null
            });
        }
        catch (PostgresException ex)
            when (ex.SqlState == PostgresErrorCodes.ForeignKeyViolation)
        {
            await tx.RollbackAsync();

            return Conflict(new {
                success = false,
                message = "No se puede eliminar porque existen relaciones protegidas en PostgreSQL."
            });
        }
    }
}
