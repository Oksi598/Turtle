namespace Turtle.Api.Models;

/// <summary>
/// Користувач сайту. Реєстрація не потрібна: браузер отримує токен сесії
/// (POST /api/session) і надсилає його в заголовку X-Turtle-Token.
/// </summary>
public class User
{
    public int Id { get; set; }
    public string Token { get; set; } = "";
    public string Name { get; set; } = "";
    public string Phone { get; set; } = "";
    public string Email { get; set; } = "";
    public DateTime CreatedAt { get; set; }

    public List<Address> Addresses { get; set; } = new();
}
