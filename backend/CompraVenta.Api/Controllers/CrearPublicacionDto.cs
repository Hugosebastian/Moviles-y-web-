namespace CompraVenta.Api.Controllers;

public class CrearPublicacionDto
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
