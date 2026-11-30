using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Net.Mail;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace CompraVenta.Api.Controllers;

[ApiController]
[Route("api/empresas")]
public class EmpresasController : ControllerBase
{
    private readonly IConfiguration _config;

    

    public EmpresasController(IConfiguration config) => _config = config;




// GET /api/empresas: obtener las empresas asociadas al usuario autenticado mediante JWT.
[HttpGet]
[Authorize]
public async Task<IActionResult> ListarMisEmpresas()
{
    var run = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
              ?? User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value
              ?? User.FindFirst("sub")?.Value;

    if (string.IsNullOrWhiteSpace(run))
        return Unauthorized(new {
            success = false,
            message = "Usuario no identificado.",
            data = (object?)null,
            errors = (string[]?)null
        });

    var cadena = _config.GetConnectionString("Default")
        ?? throw new InvalidOperationException("Falta la conexión.");

    await using var conexion = new NpgsqlConnection(cadena);
    await conexion.OpenAsync();

    const string sql = """
        SELECT e.rut, e.nombre, e.correo, e.giro, e.web,
               d.calle, d.numero, d.codigo_postal, d.sector,
               d.id_comuna
        FROM empresa e
        JOIN direccion d ON d.id_direccion = e.id_direccion
        JOIN usuario_forma_parte_empresa ufe
          ON ufe.rut_empresa = e.rut
        WHERE ufe.run_usuario = @run
        ORDER BY e.nombre
        """;

    await using var cmd = new NpgsqlCommand(sql, conexion);
    cmd.Parameters.AddWithValue("run", run);

    var empresas = new List<object>();
    await using var lector = await cmd.ExecuteReaderAsync();

    while (await lector.ReadAsync())
    {
        empresas.Add(new {
            rut = lector.GetString(0),
            runEmpresa = lector.GetString(0),
            nombre = lector.GetString(1),
            nombreEmpresa = lector.GetString(1),
            correo = lector.GetString(2),
            giro = lector.GetString(3),
            web = lector.IsDBNull(4) ? null : lector.GetString(4),
            calle = lector.GetString(5),
            numero = lector.GetInt32(6),
            codigoPostal = lector.GetInt32(7),
            sector = lector.IsDBNull(8) ? null : lector.GetString(8),
            comunaId = lector.GetInt32(9),
            propietarioRun = run
        });
    }

    return Ok(new {
        success = true,
        message = "Empresas obtenidas correctamente.",
        data = empresas,
        errors = (string[]?)null
    });
}





    public sealed class CrearEmpresaDto
    {
        public string? Rut { get; set; }
        public string? Nombre { get; set; }
        public string? Correo { get; set; }
        public string? Giro { get; set; }
        public string? Web { get; set; }
        public string? Calle { get; set; }
        public int? Numero { get; set; }
        public int? CodigoPostal { get; set; }
        public string? Sector { get; set; }
        public int? ComunaId { get; set; }
    }

    // POST /api/empresas: validar y registrar una empresa con su dirección
    // y asociarla al usuario autenticado en PostgreSQL.
    [HttpPost]
    [Authorize]
    public async Task<IActionResult> Crear([FromBody] CrearEmpresaDto datos)
    {
        var run = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                  ?? User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value
                  ?? User.FindFirst("sub")?.Value;

        if (string.IsNullOrWhiteSpace(run))
            return Unauthorized(new { success = false, message = "Token sin usuario válido.", data = (object?)null, errors = (string[]?)null });

        var rut = datos.Rut?.Trim().Replace(".", "").ToUpperInvariant();
        var nombre = datos.Nombre?.Trim();
        var correo = datos.Correo?.Trim();
        var giro = datos.Giro?.Trim();
        var calle = datos.Calle?.Trim();

        if (string.IsNullOrWhiteSpace(rut) || rut.Length > 30 ||
            string.IsNullOrWhiteSpace(nombre) || nombre.Length > 150 ||
            string.IsNullOrWhiteSpace(correo) || correo.Length > 200 ||
            string.IsNullOrWhiteSpace(giro) || giro.Length > 150 ||
            string.IsNullOrWhiteSpace(calle) || calle.Length > 200 ||
            datos.Numero is null or < 1 || datos.CodigoPostal is null or < 0 ||
            datos.ComunaId is null or <= 0 ||
            (datos.Web?.Length ?? 0) > 300 || (datos.Sector?.Length ?? 0) > 150)
            return BadRequest(new { success = false, message = "Datos de empresa inválidos.", data = (object?)null, errors = new[] { "Revisa RUT, nombre, correo, giro y dirección (número, código postal y comuna)." } });

        try { _ = new MailAddress(correo!); }
        catch (FormatException)
        {
            return BadRequest(new { success = false, message = "Correo inválido.", data = (object?)null, errors = (string[]?)null });
        }

        var cadena = _config.GetConnectionString("Default")
            ?? throw new InvalidOperationException("Falta ConnectionStrings:Default.");

        await using var conexion = new NpgsqlConnection(cadena);
        await conexion.OpenAsync();
        await using var tx = await conexion.BeginTransactionAsync();

        async Task<object?> Scalar(string sql, params NpgsqlParameter[] parametros)
        {
            await using var cmd = new NpgsqlCommand(sql, conexion, tx);
            cmd.Parameters.AddRange(parametros);
            return await cmd.ExecuteScalarAsync();
        }
        static NpgsqlParameter P(string nombreParam, object? valor)
            => new(nombreParam, valor ?? DBNull.Value);

        // En este modelo los IDs son INTEGER sin IDENTITY; evita IDs repetidos
        // entre registros concurrentes efectuados por este endpoint.
        await Scalar("SELECT pg_advisory_xact_lock(20261123, 2)");

        var relacionExiste = await Scalar("""
            SELECT EXISTS (
                SELECT 1 FROM usuario u
                JOIN comuna c ON c.id_comuna = @comuna
                WHERE u.run = @run
            )
            """, P("run", run), P("comuna", datos.ComunaId));

        if (relacionExiste is not true)
            return BadRequest(new { success = false, message = "Usuario o comuna inexistente.", data = (object?)null, errors = (string[]?)null });

        var empresaExiste = await Scalar("SELECT EXISTS (SELECT 1 FROM empresa WHERE rut = @rut)", P("rut", rut));
        if (empresaExiste is true)
            return Conflict(new { success = false, message = "Ya existe una empresa con ese RUT.", data = (object?)null, errors = (string[]?)null });

        var direccionId = Convert.ToInt32(await Scalar("SELECT COALESCE(MAX(id_direccion), 0) + 1 FROM direccion"));

        await Scalar("""
            INSERT INTO direccion (id_direccion, calle, numero, codigo_postal, sector, id_comuna)
            VALUES (@id, @calle, @numero, @postal, @sector, @comuna)
            RETURNING id_direccion
            """, P("id", direccionId), P("calle", calle), P("numero", datos.Numero),
            P("postal", datos.CodigoPostal), P("sector", datos.Sector?.Trim()), P("comuna", datos.ComunaId));

        await Scalar("""
            INSERT INTO empresa (rut, id_direccion, web, nombre, correo, giro)
            VALUES (@rut, @direccion, @web, @nombre, @correo, @giro)
            RETURNING rut
            """, P("rut", rut), P("direccion", direccionId), P("web", datos.Web?.Trim()),
            P("nombre", nombre), P("correo", correo), P("giro", giro));

        await Scalar("""
            INSERT INTO usuario_forma_parte_empresa (run_usuario, rut_empresa)
            VALUES (@run, @rut)
            RETURNING run_usuario
            """, P("run", run), P("rut", rut));

        // Asignar el rol Emprendedor al usuario que registra la empresa.
        // Se ejecuta dentro de la misma transacción.
        await Scalar("""
            INSERT INTO usuario_rol (run_usuario, id_rol)
            VALUES (@run, 3)
            ON CONFLICT (run_usuario, id_rol) DO NOTHING
            RETURNING run_usuario
            """, P("run", run));
        await tx.CommitAsync();
        return StatusCode(201, new
        {
            success = true,
            message = "Empresa registrada correctamente.",
            data = new { rut, nombre, correo, giro, direccionId, comunaId = datos.ComunaId, runUsuario = run },
            errors = (string[]?)null
        });
    }
}
