namespace Turtle.Api.Models;

/// <summary>Оформлене замовлення (особисте або групове), яке передано в заклад.</summary>
public class Order
{
    public int Id { get; set; }
    /// <summary>Хто оформив: сам користувач або організатор групи.</summary>
    public int UserId { get; set; }
    public User? User { get; set; }

    public int RestaurantId { get; set; }
    public Restaurant? Restaurant { get; set; }

    /// <summary>Заповнено, якщо замовлення групове.</summary>
    public int? GroupOrderId { get; set; }

    public string DeliveryAddress { get; set; } = "";
    public int ItemsTotal { get; set; }
    public int DeliveryFee { get; set; }
    public int Total { get; set; }
    /// <summary>Останні 4 цифри картки (для особистого замовлення).</summary>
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
    /// <summary>Для групового замовлення — чия це страва.</summary>
    public string MemberName { get; set; } = "";
}
