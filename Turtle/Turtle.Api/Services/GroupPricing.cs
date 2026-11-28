using Turtle.Api.Models;

namespace Turtle.Api.Services;

public record MemberPrice(int ItemsTotal, int DeliveryShare, int Total);

/// <summary>
/// Розрахунок, хто скільки платить у груповому замовленні.
/// Частка доставки фіксується в момент оплати; решта доставки ділиться між тими,
/// хто ще не оплатив (порівну або пропорційно до суми їхніх страв).
/// </summary>
public static class GroupPricing
{
    public static Dictionary<int, MemberPrice> Calculate(GroupOrder group, int deliveryFee)
    {
        var result = new Dictionary<int, MemberPrice>();

        var paid = group.Members.Where(m => m.Status == PaymentStatus.Paid).ToList();
        foreach (var m in paid)
            result[m.Id] = new MemberPrice(m.PaidAmount - m.PaidDeliveryShare, m.PaidDeliveryShare, m.PaidAmount);

        var unpaid = group.Members
            .Where(m => m.Status != PaymentStatus.Paid && m.ItemsTotal > 0)
            .OrderBy(m => m.JoinedAt).ThenBy(m => m.Id)
            .ToList();

        var remainingFee = Math.Max(0, deliveryFee - paid.Sum(m => m.PaidDeliveryShare));
        var shares = Split(remainingFee, unpaid.Select(m => m.ItemsTotal).ToList(), group.SplitDeliveryEqually);

        for (var i = 0; i < unpaid.Count; i++)
        {
            var items = unpaid[i].ItemsTotal;
            result[unpaid[i].Id] = new MemberPrice(items, shares[i], items + shares[i]);
        }

        foreach (var m in group.Members.Where(m => !result.ContainsKey(m.Id)))
            result[m.Id] = new MemberPrice(0, 0, 0);

        return result;
    }

    /// <summary>Ділить суму на частини: порівну (з залишком на перших) або пропорційно вагам.</summary>
    public static int[] Split(int amount, IReadOnlyList<int> weights, bool equally)
    {
        var n = weights.Count;
        var parts = new int[n];
        if (n == 0 || amount <= 0) return parts;

        if (equally)
        {
            var baseShare = amount / n;
            var remainder = amount % n;
            for (var i = 0; i < n; i++) parts[i] = baseShare + (i < remainder ? 1 : 0);
            return parts;
        }

        var totalWeight = weights.Sum();
        var assigned = 0;
        for (var i = 0; i < n - 1; i++)
        {
            parts[i] = (int)Math.Round((double)amount * weights[i] / totalWeight, MidpointRounding.AwayFromZero);
            assigned += parts[i];
        }
        parts[n - 1] = amount - assigned;
        return parts;
    }
}
