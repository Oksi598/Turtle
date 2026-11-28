using Turtle.Api.Dtos;

namespace Turtle.Api.Services;

/// <summary>
/// Етапи доставки. Для демонстрації час пришвидшено:
/// приготування починається через 15 с, кур’єр виїжджає через 40 с, доставка — через 75 с.
/// </summary>
public static class OrderTracking
{
    private static readonly (string Title, int AtSeconds)[] Stages =
    {
        ("Замовлення прийнято закладом", 0),
        ("Заклад готує замовлення", 15),
        ("Кур’єр в дорозі", 40),
        ("Доставлено", 75)
    };

    public static int CurrentStep(DateTime createdAtUtc, DateTime nowUtc)
    {
        var seconds = (nowUtc - createdAtUtc).TotalSeconds;
        var step = 0;
        for (var i = 0; i < Stages.Length; i++)
            if (seconds >= Stages[i].AtSeconds) step = i;
        return step;
    }

    public static string StepTitle(int step) => Stages[step].Title;

    public static List<TrackStepDto> Steps(DateTime createdAtUtc, DateTime nowUtc)
    {
        var current = CurrentStep(createdAtUtc, nowUtc);
        var steps = new List<TrackStepDto>();
        for (var i = 0; i < Stages.Length; i++)
        {
            var state = i < current ? "done" : i == current ? (i == Stages.Length - 1 ? "done" : "current") : "next";
            DateTime? at = i <= current ? Mapper.Utc(createdAtUtc.AddSeconds(Stages[i].AtSeconds)) : null;
            steps.Add(new TrackStepDto(Stages[i].Title, at, state));
        }
        return steps;
    }
}
