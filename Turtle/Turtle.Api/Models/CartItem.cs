namespace Turtle.Api.Models;

/// <summary>Страва в кошику учасника групового замовлення.</summary>
public class CartItem
{
    public int Id { get; set; }
    public int GroupMemberId { get; set; }
    public GroupMember? GroupMember { get; set; }

    public int DishId { get; set; }
    public Dish? Dish { get; set; }

    public int Quantity { get; set; }
}
