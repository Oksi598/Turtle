using Turtle.Api.Data;
using Turtle.Api.Models;

namespace Turtle.Api.Services;

/// <summary>Створює сповіщення. Зберігаються разом з основною зміною (SaveChanges викликає контролер).</summary>
public static class NotificationService
{
    public static void Notify(TurtleDbContext db, int userId, string text, string kind = "info", string link = "")
    {
        db.Notifications.Add(new Notification
        {
            UserId = userId,
            Text = text,
            Kind = kind,
            Link = link,
            CreatedAt = DateTime.UtcNow
        });
    }
}
