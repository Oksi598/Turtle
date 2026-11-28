namespace Turtle.Api.Models;

/// <summary>Страва в меню закладу.</summary>
public class Dish
{
    public int Id { get; set; }
    public int RestaurantId { get; set; }
    public Restaurant? Restaurant { get; set; }

    public string Name { get; set; } = "";
    public string Description { get; set; } = "";
    /// <summary>Ціна в гривнях.</summary>
    public int Price { get; set; }
    /// <summary>Розділ меню (вкладка): Піца, Салати, Напої…</summary>
    public string Category { get; set; } = "";
    public string ImageUrl { get; set; } = "";
    public bool IsPopular { get; set; }
}
