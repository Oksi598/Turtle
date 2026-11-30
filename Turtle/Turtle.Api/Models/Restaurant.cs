using System.ComponentModel.DataAnnotations.Schema;

namespace Turtle.Api.Models;

public class Restaurant
{
    public int Id { get; set; }
    public string Slug { get; set; } = "";
    public string Name { get; set; } = "";
    public string ImageUrl { get; set; } = "";
    public double Rating { get; set; }
    public int DeliveryMinutesFrom { get; set; }
    public int DeliveryMinutesTo { get; set; }
    public int DeliveryFee { get; set; }
    public int MinOrder { get; set; }
    public string Categories { get; set; } = "";
    public bool AllowsGroupOrders { get; set; }

    public List<Dish> Dishes { get; set; } = new();

    [NotMapped]
    public IEnumerable<string> CategoryList =>
        Categories.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
}
