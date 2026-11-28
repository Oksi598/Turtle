using Turtle.Api.Dtos;

namespace Turtle.Api.Services;

/// <summary>
/// Імітація платіжного шлюзу. Справжні гроші не списуються.
/// Картка •••• 0002 навмисно повертає відмову — це альтернативна гілка сценарію.
/// </summary>
public static class PaymentService
{
    public static readonly IReadOnlyList<CardDto> Cards = new[]
    {
        new CardDto("4417", "Visa", "основна"),
        new CardDto("0002", "Mastercard", "кредитна")
    };

    public static void Charge(string? cardLast4, int amount)
    {
        if (string.IsNullOrWhiteSpace(cardLast4) || Cards.All(c => c.Last4 != cardLast4))
            throw ApiException.BadRequest("Оберіть картку для оплати");

        if (amount <= 0)
            throw ApiException.BadRequest("Немає що оплачувати: спочатку додайте страви");

        if (cardLast4 == "0002")
            throw new ApiException(StatusCodes.Status402PaymentRequired,
                "Оплата не пройшла: на картці •••• 0002 недостатньо коштів. Оберіть іншу картку й спробуйте ще раз.");
    }
}
