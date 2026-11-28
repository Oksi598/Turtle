namespace Turtle.Api.Models;

/// <summary>Сповіщення для користувача (дзвіночок у шапці й toast).</summary>
public class Notification
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public User? User { get; set; }

    public string Text { get; set; } = "";
    /// <summary>info — інформація, success — успіх, warning — нагадування.</summary>
    public string Kind { get; set; } = "info";
    /// <summary>Куди веде клік по сповіщенню, наприклад /g/AB12CD.</summary>
    public string Link { get; set; } = "";
    public DateTime CreatedAt { get; set; }
    public bool IsRead { get; set; }
}
