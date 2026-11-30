namespace Turtle.Api.Models;

public enum GroupStatus
{
    Collecting,
    Placed
}


public class GroupOrder
{
    public int Id { get; set; }
    public string Code { get; set; } = "";
    public string Name { get; set; } = "";

    public int RestaurantId { get; set; }
    public Restaurant? Restaurant { get; set; }

    public int OrganizerId { get; set; }
    public User? Organizer { get; set; }

    public string DeliveryAddress { get; set; } = "";
    public DateTime Deadline { get; set; }
    public bool SplitDeliveryEqually { get; set; } = true;
    public bool AutoRemind { get; set; } = true;

    public GroupStatus Status { get; set; } = GroupStatus.Collecting;
    public DateTime CreatedAt { get; set; }
    public DateTime? LastManualReminderAt { get; set; }

    public List<GroupMember> Members { get; set; } = new();

    public bool IsDeadlinePassed(DateTime utcNow) => utcNow >= Deadline;
}
