using Microsoft.EntityFrameworkCore;
using Turtle.Api.Data;
using Turtle.Api.Models;

namespace Turtle.Api.Services;

/// <summary>
/// Визначає поточного користувача за токеном із заголовка X-Turtle-Token.
/// Токен видається один раз (POST /api/session) і зберігається в браузері.
/// </summary>
public class CurrentUserService
{
    public const string HeaderName = "X-Turtle-Token";

    private readonly TurtleDbContext _db;
    private readonly IHttpContextAccessor _http;
    private User? _user;

    public CurrentUserService(TurtleDbContext db, IHttpContextAccessor http)
    {
        _db = db;
        _http = http;
    }

    public async Task<User> GetAsync()
    {
        if (_user != null) return _user;

        var token = _http.HttpContext?.Request.Headers[HeaderName].ToString();
        if (string.IsNullOrWhiteSpace(token))
            throw new ApiException(StatusCodes.Status401Unauthorized, "Сесію не знайдено. Оновіть сторінку.");

        _user = await _db.Users
            .Include(u => u.Addresses)
            .FirstOrDefaultAsync(u => u.Token == token);

        return _user ?? throw new ApiException(StatusCodes.Status401Unauthorized, "Сесія застаріла. Оновіть сторінку.");
    }
}
