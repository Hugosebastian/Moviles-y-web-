using System.Text;
using CompraVenta.Api.Data;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Npgsql;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers()
    .ConfigureApiBehaviorOptions(options =>
    {
        options.InvalidModelStateResponseFactory = context =>
        {
            var errores = context.ModelState.Values
                .SelectMany(v => v.Errors)
                .Select(e => e.ErrorMessage)
                .ToArray();
            return new BadRequestObjectResult(new
            {
                success = false,
                message = "Datos inválidos.",
                data = (object?)null,
                errors = errores
            });
        };
    });

var connectionString = builder.Configuration.GetConnectionString("Default")
    ?? throw new InvalidOperationException("Falta ConnectionStrings:Default.");
builder.Services.AddDbContext<AppDbContext>(options => options.UseNpgsql(connectionString));

var jwtKey = builder.Configuration["Jwt:Key"]
    ?? throw new InvalidOperationException("Falta Jwt:Key. Configúralo en user-secrets.");
if (Encoding.UTF8.GetByteCount(jwtKey) < 32)
    throw new InvalidOperationException("Jwt:Key debe tener al menos 32 bytes.");

const string issuer = "CompraVenta.Api";
const string audience = "CompraVenta.Frontend";
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = issuer,
            ValidateAudience = true,
            ValidAudience = audience,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            ClockSkew = TimeSpan.FromSeconds(30),
            NameClaimType = "sub"
        };
        options.Events = new JwtBearerEvents
        {
            OnTokenValidated = async context =>
            {
                var run = context.Principal?.FindFirst("sub")?.Value;

                if (string.IsNullOrWhiteSpace(run))
                {
                    context.Fail("Token sin usuario.");
                    return;
                }

                var cadena = context.HttpContext.RequestServices
                    .GetRequiredService<IConfiguration>()
                    .GetConnectionString("Default");

                await using var conexion = new NpgsqlConnection(cadena);
                await conexion.OpenAsync();

                await using var comando = new NpgsqlCommand(
                    "SELECT estado_cuenta FROM usuario WHERE run = @run",
                    conexion);

                comando.Parameters.AddWithValue("run", run);

                var estado = await comando.ExecuteScalarAsync();

                if (estado is not string valor || valor != "Activa")
                {
                    context.Fail("Cuenta bloqueada o inexistente.");
                }
            },

            OnChallenge = async context =>
            {
                context.HandleResponse();
                context.Response.StatusCode = 401;
                await context.Response.WriteAsJsonAsync(new
                {
                    success = false, message = "Debes iniciar sesión.",
                    data = (object?)null, errors = (string[]?)null
                });
            },
            OnForbidden = async context =>
            {
                context.Response.StatusCode = 403;
                await context.Response.WriteAsJsonAsync(new
                {
                    success = false, message = "No tienes permiso para esta operación.",
                    data = (object?)null, errors = (string[]?)null
                });
            }
        };
    });
builder.Services.AddAuthorization();
// Permitir solicitudes desde nuestro frontend React
builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendReact", policy =>
    {
        policy.WithOrigins("http://localhost:5173")
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});
var app = builder.Build();
app.UseCors("FrontendReact");
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.Run();
