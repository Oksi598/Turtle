using System.ComponentModel.DataAnnotations.Schema;

namespace Turtle.Api.Models;

/// <summary>Збережена адреса доставки користувача.</summary>
public class Address
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public User? User { get; set; }

    /// <summary>Назва адреси: Дім, Робота, Друзі, Інше.</summary>
    public string Label { get; set; } = "";
    /// <summary>Вулиця й номер будинку.</summary>
    public string Street { get; set; } = "";
    /// <summary>Квартира, поверх, коментар кур’єру.</summary>
    public string Note { get; set; } = "";
    public bool IsDefault { get; set; }

    [NotMapped]
    public string FullText => string.IsNullOrWhiteSpace(Note) ? Street : $"{Street}, {Note}";
}
