using Microsoft.AspNetCore.Mvc;
using Turtle.Api.Data;
using Turtle.Api.Dtos;
using Turtle.Api.Models;

namespace Turtle.Api.Controllers;

/// <summary>Видає новий токен сесії. Викликається фронтендом один раз на браузер.</summary>
[ApiController]
[Route("api/session")]
public class SessionController : ControllerBase
{
    private readonly TurtleDbContext _db;

    public SessionController(TurtleDbContext db) => _db = db;

    [HttpPost]
    public async Task<SessionDto> Create()
    {
        var user = new User
        {
            Token = Guid.NewGuid().ToString("N"),
            CreatedAt = DateTime.UtcNow
        };
        _db.Users.Add(user);
        await _db.SaveChangesAsync();
        return new SessionDto(user.Token);
    }
}
