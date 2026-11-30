namespace Turtle.Api.Models;

public class Order
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public User? User { get; set; }

    public int RestaurantId { get; set; }
    public Restaurant? Restaurant { get; set; }

    public int? GroupOrderId { get; set; }

    public string DeliveryAddress { get; set; } = "";
    public int ItemsTotal { get; set; }
    public int DeliveryFee { get; set; }
    public int Total { get; set; }
    public string CardLast4 { get; set; } = "";
    public DateTime CreatedAt { get; set; }

    public List<OrderItem> Items { get; set; } = new();
}

public class OrderItem
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public Order? Order { get; set; }

    public int DishId { get; set; }
    public string Name { get; set; } = "";
    public int Price { get; set; }
    public int Quantity { get; set; }
    public string MemberName { get; set; } = "";
}
