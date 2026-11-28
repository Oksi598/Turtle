using Turtle.Api.Dtos;
using Turtle.Api.Models;

namespace Turtle.Api.Services;

/// <summary>Перетворення сутностей бази на DTO для фронтенду.</summary>
public static class Mapper
{
    /// <summary>SQLite не зберігає «вид» дати, тому явно позначаємо всі дати як UTC.</summary>
    public static DateTime Utc(DateTime value) => DateTime.SpecifyKind(value, DateTimeKind.Utc);

    public static RestaurantDto ToDto(Restaurant r) => new(
        r.Id, r.Slug, r.Name, r.ImageUrl, r.Rating,
        $"{r.DeliveryMinutesFrom}–{r.DeliveryMinutesTo} хв",
        r.DeliveryFee, r.MinOrder, r.CategoryList.ToList(), r.AllowsGroupOrders);

    public static DishDto ToDto(Dish d) =>
        new(d.Id, d.Name, d.Description, d.Price, d.Category, d.ImageUrl, d.IsPopular);

    public static AddressDto ToDto(Address a) =>
        new(a.Id, a.Label, a.Street, a.Note, a.IsDefault);

    public static NotificationDto ToDto(Notification n) =>
        new(n.Id, n.Text, n.Kind, n.Link, Utc(n.CreatedAt), n.IsRead);

    /// <summary>
    /// Статус оплати учасника для бейджа: оплачено / очікує / не оплатив.
    /// «Не оплатив» — якщо збір завершився або учасник уже отримав нагадування.
    /// </summary>
    public static string MemberStatus(GroupMember m, GroupOrder g, DateTime nowUtc)
    {
        if (m.Status == PaymentStatus.Paid) return "paid";
        if (g.IsDeadlinePassed(nowUtc) || m.RemindedAt != null) return "unpaid";
        return "waiting";
    }

    public static List<MemberDto> ToMemberDtos(GroupOrder g, int? myUserId, DateTime nowUtc)
    {
        var prices = GroupPricing.Calculate(g, g.Restaurant?.DeliveryFee ?? 0);
        return g.Members
            .OrderByDescending(m => m.IsOrganizer).ThenBy(m => m.JoinedAt).ThenBy(m => m.Id)
            .Select(m =>
            {
                var p = prices[m.Id];
                var lines = m.Items
                    .OrderBy(i => i.Id)
                    .Select(i => new CartLineDto(i.DishId, i.Dish?.Name ?? "", i.Dish?.Price ?? 0, i.Quantity, i.Dish?.ImageUrl ?? ""))
                    .ToList();
                return new MemberDto(m.Id, m.DisplayName, m.IsOrganizer, m.UserId == myUserId,
                    MemberStatus(m, g, nowUtc), lines, p.ItemsTotal, p.DeliveryShare, p.Total);
            })
            .ToList();
    }

    /// <summary>Учасники, які мають щось оплатити (додали страви) або вже оплатили.</summary>
    public static List<GroupMember> Payers(GroupOrder g) =>
        g.Members.Where(m => m.Status == PaymentStatus.Paid || m.ItemsTotal > 0).ToList();

    /// <summary>Чи може організатор оформити замовлення і чому ні.</summary>
    public static (bool CanPlace, string Hint) PlaceState(GroupOrder g, DateTime nowUtc)
    {
        if (g.Status == GroupStatus.Placed) return (false, "Замовлення вже оформлено");

        var payers = Payers(g);
        if (payers.Count == 0) return (false, "Додайте хоча б одну страву");

        var paid = payers.Where(m => m.Status == PaymentStatus.Paid).ToList();
        var unpaid = payers.Where(m => m.Status != PaymentStatus.Paid).ToList();
        var minOrder = g.Restaurant?.MinOrder ?? 0;

        if (unpaid.Count > 0 && !g.IsDeadlinePassed(nowUtc))
        {
            var names = string.Join(", ", unpaid.Select(m => m.DisplayName));
            return (false, $"Чекаємо оплату: {names}");
        }

        if (paid.Count == 0) return (false, "Ніхто не оплатив свою частину");

        var paidItems = paid.Sum(m => m.PaidAmount - m.PaidDeliveryShare);
        if (paidItems < minOrder)
            return (false, $"Мінімальне замовлення — {minOrder} ₴, оплачено страв на {paidItems} ₴");

        return unpaid.Count > 0
            ? (true, "Збір завершено. Хто не оплатив, не увійде в замовлення")
            : (true, "Усі оплатили — можна оформлювати");
    }

    public static GroupDto ToDto(GroupOrder g, User me, DateTime nowUtc, int? orderId)
    {
        var members = ToMemberDtos(g, me.Id, nowUtc);
        var myMember = g.Members.FirstOrDefault(m => m.UserId == me.Id);
        var (canPlace, hint) = PlaceState(g, nowUtc);
        var payers = Payers(g);

        return new GroupDto(
            g.Code,
            g.Name,
            ToDto(g.Restaurant!),
            g.DeliveryAddress,
            Utc(g.Deadline),
            g.IsDeadlinePassed(nowUtc),
            g.Status == GroupStatus.Placed ? "placed" : "collecting",
            g.SplitDeliveryEqually,
            g.AutoRemind,
            g.Members.FirstOrDefault(m => m.IsOrganizer)?.DisplayName ?? "",
            g.OrganizerId == me.Id,
            myMember?.Id,
            members,
            members.Sum(m => m.ItemsTotal),
            g.Restaurant?.DeliveryFee ?? 0,
            members.Sum(m => m.Total),
            payers.Count(m => m.Status == PaymentStatus.Paid),
            payers.Count,
            canPlace && g.OrganizerId == me.Id,
            hint,
            orderId);
    }
}
