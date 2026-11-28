namespace Turtle.Api.Services;

/// <summary>Спільні перевірки введених даних.</summary>
public static class Validation
{
    public static string PersonName(string? value)
    {
        var name = (value ?? "").Trim();
        if (name.Length == 0)
            throw ApiException.BadRequest("Введіть ім’я, щоб друзі вас впізнали");
        if (name.Length < 2 || name.Length > 40)
            throw ApiException.BadRequest("Ім’я має містити від 2 до 40 символів");
        return name;
    }

    public static int Quantity(int quantity, bool allowZero)
    {
        if (quantity < (allowZero ? 0 : 1) || quantity > 20)
            throw ApiException.BadRequest("Кількість має бути від 1 до 20");
        return quantity;
    }
}
