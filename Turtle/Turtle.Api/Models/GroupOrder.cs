namespace Turtle.Api.Models;

public enum GroupStatus
{
    /// <summary>Триває збір страв і оплат.</summary>
    Collecting,
    /// <summary>Замовлення передано в заклад.</summary>
    Placed
}

/// <summary>
/// Групове замовлення: організатор створює групу, ділиться посиланням /g/{Code},
/// кожен учасник додає свої страви й оплачує лише свою частину.
/// </summary>
public class GroupOrder
{
    public int Id { get; set; }
    /// <summary>Код для посилання-запрошення.</summary>
    public string Code { get; set; } = "";
    public string Name { get; set; } = "";

    public int RestaurantId { get; set; }
    public Restaurant? Restaurant { get; set; }

    public int OrganizerId { get; set; }
    public User? Organizer { get; set; }

    /// <summary>Адреса доставки (копія адреси організатора на момент створення).</summary>
    public string DeliveryAddress { get; set; } = "";
    /// <summary>Час завершення збору замовлень (UTC).</summary>
    public DateTime Deadline { get; set; }
    /// <summary>true — доставка ділиться порівну, false — пропорційно до суми страв.</summary>
    public bool SplitDeliveryEqually { get; set; } = true;
    /// <summary>Автоматично нагадувати учасникам про оплату за 15 хв до дедлайну.</summary>
    public bool AutoRemind { get; set; } = true;

    public GroupStatus Status { get; set; } = GroupStatus.Collecting;
    public DateTime CreatedAt { get; set; }
    public DateTime? LastManualReminderAt { get; set; }

    public List<GroupMember> Members { get; set; } = new();

    public bool IsDeadlinePassed(DateTime utcNow) => utcNow >= Deadline;
}
