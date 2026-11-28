using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Turtle.Api.Data;
using Turtle.Api.Dtos;
using Turtle.Api.Services;

namespace Turtle.Api.Controllers;

/// <summary>Сповіщення користувача. Фронтенд опитує цей метод кожні кілька секунд.</summary>
[ApiController]
[Route("api/notifications")]
public class NotificationsController : ControllerBase
{
    private readonly TurtleDbContext _db;
    private readonly CurrentUserService _currentUser;

    public NotificationsController(TurtleDbContext db, CurrentUserService currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    /// <summary>Без afterId — останні 20 сповіщень; з afterId — лише нові, з Id більшим за afterId.</summary>
    [HttpGet]
    public async Task<NotificationsDto> Get([FromQuery] int? afterId)
    {
        var user = await _currentUser.GetAsync();

        var all = await _db.Notifications.Where(n => n.UserId == user.Id).ToListAsync();
        var items = afterId.HasValue
            ? all.Where(n => n.Id > afterId.Value).OrderBy(n => n.Id).ToList()
            : all.OrderByDescending(n => n.Id).Take(20).ToList();

        return new NotificationsDto(items.Select(Mapper.ToDto).ToList(), all.Count(n => !n.IsRead));
    }

    [HttpPost("read")]
    public async Task<IActionResult> MarkAllRead()
    {
        var user = await _currentUser.GetAsync();
        var unread = await _db.Notifications.Where(n => n.UserId == user.Id && !n.IsRead).ToListAsync();
        foreach (var n in unread) n.IsRead = true;
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
