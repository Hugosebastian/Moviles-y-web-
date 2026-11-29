
namespace CompraVenta.Api.Validaciones;

public static class ValidadorRun
{
    public static bool EsValido(string? run)
    {
        if (string.IsNullOrWhiteSpace(run))
            return false;

        string limpio = run.Trim()
            .Replace(".", "")
            .Replace("-", "")
            .ToUpperInvariant();

        if (limpio.Length < 2 || limpio.Length > 9)
            return false;

        string numero = limpio[..^1];
        char digito = limpio[^1];

        if (!numero.All(char.IsAsciiDigit))
            return false;

        if (!int.TryParse(numero, out int rut) || rut <= 0)
            return false;

        int suma = 0;
        int multiplicador = 2;

        while (rut > 0)
        {
            suma += (rut % 10) * multiplicador;
            rut /= 10;

            multiplicador =
                multiplicador == 7 ? 2 : multiplicador + 1;
        }

        int resultado = 11 - (suma % 11);

        char esperado = resultado switch
        {
            11 => '0',
            10 => 'K',
            _ => (char)('0' + resultado)
        };

        return digito == esperado;
    }
}
