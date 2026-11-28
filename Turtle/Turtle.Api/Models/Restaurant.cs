using System.ComponentModel.DataAnnotations.Schema;

namespace Turtle.Api.Models;

/// <summary>Заклад (ресторан) із меню.</summary>
public class Restaurant
{
    public int Id { get; set; }
    /// <summary>Частина адреси сторінки: /r/craft-pizza</summary>
    public string Slug { get; set; } = "";
    public string Name { get; set; } = "";
    public string ImageUrl { get; set; } = "";
    public double Rating { get; set; }
    public int DeliveryMinutesFrom { get; set; }
    public int DeliveryMinutesTo { get; set; }
    /// <summary>Вартість доставки в гривнях (0 — безкоштовно).</summary>
    public int DeliveryFee { get; set; }
    /// <summary>Мінімальна сума замовлення в гривнях.</summary>
    public int MinOrder { get; set; }
    /// <summary>Категорії через кому, наприклад «Піца,Напої».</summary>
    public string Categories { get; set; } = "";
    /// <summary>Чи підтримує заклад групове замовлення.</summary>
    public bool AllowsGroupOrders { get; set; }

    public List<Dish> Dishes { get; set; } = new();

    [NotMapped]
    public IEnumerable<string> CategoryList =>
        Categories.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
}
