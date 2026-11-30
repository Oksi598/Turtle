namespace Turtle.Api.Models;

public class CartItem
{
    public int Id { get; set; }
    public int GroupMemberId { get; set; }
    public GroupMember? GroupMember { get; set; }

    public int DishId { get; set; }
    public Dish? Dish { get; set; }

    public int Quantity { get; set; }
}
