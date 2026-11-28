using System.ComponentModel.DataAnnotations.Schema;

namespace Turtle.Api.Models;

public enum PaymentStatus
{
    Waiting,
    Paid
}

/// <summary>Учасник групового замовлення зі своїм кошиком.</summary>
public class GroupMember
{
    public int Id { get; set; }
    public int GroupOrderId { get; set; }
    public GroupOrder? GroupOrder { get; set; }

    public int UserId { get; set; }
    public User? User { get; set; }

    public string DisplayName { get; set; } = "";
    public bool IsOrganizer { get; set; }
    public DateTime JoinedAt { get; set; }

    public PaymentStatus Status { get; set; } = PaymentStatus.Waiting;
    /// <summary>Скільки учасник заплатив усього (страви + частка доставки).</summary>
    public int PaidAmount { get; set; }
    /// <summary>Частка доставки, зафіксована в момент оплати.</summary>
    public int PaidDeliveryShare { get; set; }
    public string PaidCardLast4 { get; set; } = "";
    public DateTime? PaidAt { get; set; }
    public DateTime? RemindedAt { get; set; }

    public List<CartItem> Items { get; set; } = new();

    [NotMapped]
    public int ItemsTotal => Items.Sum(i => (i.Dish?.Price ?? 0) * i.Quantity);
}
