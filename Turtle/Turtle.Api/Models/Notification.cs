namespace Turtle.Api.Models;

public class Notification
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public User? User { get; set; }

    public string Text { get; set; } = "";
    public string Kind { get; set; } = "info";
    public string Link { get; set; } = "";
    public DateTime CreatedAt { get; set; }
    public bool IsRead { get; set; }
}
