using System.ComponentModel.DataAnnotations.Schema;

namespace Turtle.Api.Models;

public class Address
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public User? User { get; set; }

    public string Label { get; set; } = "";
    public string Street { get; set; } = "";
    public string Note { get; set; } = "";
    public bool IsDefault { get; set; }

    [NotMapped]
    public string FullText => string.IsNullOrWhiteSpace(Note) ? Street : $"{Street}, {Note}";
}
