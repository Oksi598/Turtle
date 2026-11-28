using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Turtle.Api.Data;
using Turtle.Api.Dtos;
using Turtle.Api.Models;
using Turtle.Api.Services;

namespace Turtle.Api.Controllers;

/// <summary>
/// Групове замовлення — головна функція Turtle:
/// створення групи, приєднання за посиланням, спільний кошик, оплата своєї частини,
/// нагадування та оформлення замовлення організатором.
/// </summary>
[ApiController]
[Route("api/groups")]
public class GroupsController : ControllerBase
{
    private static readonly int[] AllowedDeadlines = { 30, 60, 90, 120 };
    private const string CodeAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    private readonly TurtleDbContext _db;
    private readonly CurrentUserService _currentUser;

    public GroupsController(TurtleDbContext db, CurrentUserService currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    /// <summary>Створити групу. Поточний користувач стає організатором.</summary>
    [HttpPost]
    public async Task<ActionResult<CodeDto>> Create(CreateGroupRequest request)
    {
        var user = await _currentUser.GetAsync();

        var restaurant = await _db.Restaurants.Include(r => r.Dishes)
            .FirstOrDefaultAsync(r => r.Slug == request.RestaurantSlug)
            ?? throw ApiException.NotFound("Заклад не знайдено");
        if (!restaurant.AllowsGroupOrders)
            throw ApiException.BadRequest("Цей заклад не підтримує групові замовлення");

        var name = (request.Name ?? "").Trim();
        if (name.Length < 2 || name.Length > 60)
            throw ApiException.BadRequest("Дайте групі назву, щоб друзі зрозуміли, куди їх запрошують");

        if (!AllowedDeadlines.Contains(request.DeadlineMinutes))
            throw ApiException.BadRequest("Оберіть час збору замовлень");

        var address = user.Addresses.FirstOrDefault(a => a.IsDefault)
            ?? throw ApiException.BadRequest("Спочатку вкажіть адресу доставки");

        if (string.IsNullOrWhiteSpace(user.Name))
            user.Name = Validation.PersonName(request.DisplayName);

        var now = DateTime.UtcNow;
        var organizer = new GroupMember
        {
            UserId = user.Id,
            DisplayName = user.Name,
            IsOrganizer = true,
            JoinedAt = now
        };

        foreach (var line in request.Items ?? new List<OrderLineRequest>())
        {
            var dish = restaurant.Dishes.FirstOrDefault(d => d.Id == line.DishId);
            if (dish == null) continue;
            organizer.Items.Add(new CartItem { DishId = dish.Id, Quantity = Validation.Quantity(line.Quantity, false) });
        }

        var group = new GroupOrder
        {
            Code = await GenerateCodeAsync(),
            Name = name,
            RestaurantId = restaurant.Id,
            OrganizerId = user.Id,
            DeliveryAddress = address.FullText,
            Deadline = now.AddMinutes(request.DeadlineMinutes),
            SplitDeliveryEqually = request.SplitDeliveryEqually,
            AutoRemind = request.AutoRemind,
            CreatedAt = now,
            Members = new List<GroupMember> { organizer }
        };

        _db.GroupOrders.Add(group);
        await _db.SaveChangesAsync();

        return StatusCode(StatusCodes.Status201Created, new CodeDto(group.Code));
    }

    /// <summary>Стан групи. Доступно всім, хто має посилання (так друг бачить, куди його запрошують).</summary>
    [HttpGet("{code}")]
    public async Task<GroupDto> Get(string code)
    {
        var user = await _currentUser.GetAsync();
        var group = await LoadAsync(code);
        return await ToDtoAsync(group, user);
    }

    /// <summary>Приєднатися до групи за посиланням (без реєстрації — лише ім’я).</summary>
    [HttpPost("{code}/join")]
    public async Task<GroupDto> Join(string code, JoinGroupRequest request)
    {
        var user = await _currentUser.GetAsync();
        var group = await LoadAsync(code);
        var now = DateTime.UtcNow;

        var existing = group.Members.FirstOrDefault(m => m.UserId == user.Id);
        if (existing != null) return await ToDtoAsync(group, user);

        if (group.Status == GroupStatus.Placed)
            throw ApiException.Conflict("Організатор уже оформив це замовлення");
        if (group.IsDeadlinePassed(now))
            throw ApiException.Conflict("Збір замовлень у цій групі вже завершено");

        var name = Validation.PersonName(request.DisplayName);
        if (group.Members.Any(m => string.Equals(m.DisplayName, name, StringComparison.OrdinalIgnoreCase)))
            throw ApiException.BadRequest("У групі вже є учасник з таким ім’ям. Додайте прізвище або ініціал.");

        if (string.IsNullOrWhiteSpace(user.Name)) user.Name = name;

        group.Members.Add(new GroupMember
        {
            GroupOrderId = group.Id,
            UserId = user.Id,
            DisplayName = name,
            JoinedAt = now
        });

        NotificationService.Notify(_db, group.OrganizerId,
            $"{name} приєднується до групи «{group.Name}»", "info", $"/g/{group.Code}");

        await _db.SaveChangesAsync();
        return await ToDtoAsync(group, user);
    }

    /// <summary>Встановити кількість страви у своєму кошику (0 — прибрати страву).</summary>
    [HttpPut("{code}/cart")]
    public async Task<GroupDto> SetCartItem(string code, SetCartItemRequest request)
    {
        var user = await _currentUser.GetAsync();
        var group = await LoadAsync(code);
        var member = RequireEditableMember(group, user);

        var dish = group.Restaurant!.Dishes.FirstOrDefault(d => d.Id == request.DishId)
            ?? throw ApiException.BadRequest("Цієї страви немає в меню закладу");
        var quantity = Validation.Quantity(request.Quantity, allowZero: true);

        var item = member.Items.FirstOrDefault(i => i.DishId == dish.Id);
        if (item == null && quantity > 0)
        {
            member.Items.Add(new CartItem { GroupMemberId = member.Id, DishId = dish.Id, Dish = dish, Quantity = quantity });
        }
        else if (item != null && quantity == 0)
        {
            member.Items.Remove(item);
            _db.CartItems.Remove(item);
        }
        else if (item != null)
        {
            item.Quantity = quantity;
        }

        await _db.SaveChangesAsync();
        return await ToDtoAsync(group, user);
    }

    /// <summary>Оплатити свою частину: свої страви + частку доставки.</summary>
    [HttpPost("{code}/pay")]
    public async Task<GroupDto> Pay(string code, PayRequest request)
    {
        var user = await _currentUser.GetAsync();
        var group = await LoadAsync(code);
        var member = RequireEditableMember(group, user);

        if (member.ItemsTotal == 0)
            throw ApiException.BadRequest("Спочатку додайте хоча б одну страву");

        var price = GroupPricing.Calculate(group, group.Restaurant!.DeliveryFee)[member.Id];
        PaymentService.Charge(request.CardLast4, price.Total);

        member.Status = PaymentStatus.Paid;
        member.PaidAmount = price.Total;
        member.PaidDeliveryShare = price.DeliveryShare;
        member.PaidCardLast4 = request.CardLast4;
        member.PaidAt = DateTime.UtcNow;

        if (!member.IsOrganizer)
            NotificationService.Notify(_db, group.OrganizerId,
                $"{member.DisplayName} оплачує свою частину · {price.Total} ₴", "success", $"/g/{group.Code}");

        await _db.SaveChangesAsync();
        return await ToDtoAsync(group, user);
    }

    /// <summary>Організатор вручну нагадує всім, хто ще не оплатив.</summary>
    [HttpPost("{code}/remind")]
    public async Task<GroupDto> Remind(string code)
    {
        var user = await _currentUser.GetAsync();
        var group = await LoadAsync(code);
        RequireOrganizer(group, user);
        RequireCollecting(group);

        var now = DateTime.UtcNow;
        if (group.LastManualReminderAt != null && now - group.LastManualReminderAt.Value < TimeSpan.FromMinutes(1))
            throw new ApiException(StatusCodes.Status429TooManyRequests, "Нагадування вже надіслано. Спробуйте за хвилину.");

        var unpaid = group.Members
            .Where(m => !m.IsOrganizer && m.Status != PaymentStatus.Paid && m.ItemsTotal > 0)
            .ToList();
        if (unpaid.Count == 0)
            throw ApiException.BadRequest("Немає кому нагадувати: усі, хто обрав страви, уже оплатили");

        foreach (var m in unpaid)
        {
            m.RemindedAt = now;
            NotificationService.Notify(_db, m.UserId,
                $"{group.Members.First(x => x.IsOrganizer).DisplayName} нагадує: оплатіть свою частину в групі «{group.Name}»",
                "warning", $"/g/{group.Code}");
        }
        group.LastManualReminderAt = now;

        await _db.SaveChangesAsync();
        return await ToDtoAsync(group, user);
    }

    /// <summary>Увімкнути або вимкнути автоматичні нагадування.</summary>
    [HttpPut("{code}/auto-remind")]
    public async Task<GroupDto> SetAutoRemind(string code, SetAutoRemindRequest request)
    {
        var user = await _currentUser.GetAsync();
        var group = await LoadAsync(code);
        RequireOrganizer(group, user);

        group.AutoRemind = request.Enabled;
        await _db.SaveChangesAsync();
        return await ToDtoAsync(group, user);
    }

    /// <summary>Учасник виходить із групи (лише якщо ще не оплатив).</summary>
    [HttpPost("{code}/leave")]
    public async Task<IActionResult> Leave(string code)
    {
        var user = await _currentUser.GetAsync();
        var group = await LoadAsync(code);
        var member = group.Members.FirstOrDefault(m => m.UserId == user.Id)
            ?? throw ApiException.BadRequest("Ви не учасник цієї групи");

        if (member.IsOrganizer)
            throw ApiException.BadRequest("Організатор не може вийти з власної групи");
        if (member.Status == PaymentStatus.Paid)
            throw ApiException.BadRequest("Ви вже оплатили свою частину — вийти з групи не можна");

        _db.CartItems.RemoveRange(member.Items.ToList());
        _db.GroupMembers.Remove(member);
        NotificationService.Notify(_db, group.OrganizerId,
            $"{member.DisplayName} виходить із групи «{group.Name}»", "info", $"/g/{group.Code}");

        await _db.SaveChangesAsync();
        return NoContent();
    }

    /// <summary>
    /// Організатор оформлює замовлення: до закладу йдуть страви всіх, хто оплатив.
    /// До дедлайну потрібно, щоб оплатили всі; після дедлайну неоплачені страви не враховуються.
    /// </summary>
    [HttpPost("{code}/place")]
    public async Task<ActionResult<IdDto>> Place(string code)
    {
        var user = await _currentUser.GetAsync();
        var group = await LoadAsync(code);
        RequireOrganizer(group, user);
        RequireCollecting(group);

        var now = DateTime.UtcNow;
        var (canPlace, hint) = Mapper.PlaceState(group, now);
        if (!canPlace) throw ApiException.BadRequest(hint);

        var paid = group.Members.Where(m => m.Status == PaymentStatus.Paid).ToList();
        var unpaid = group.Members.Where(m => m.Status != PaymentStatus.Paid && m.ItemsTotal > 0).ToList();

        var order = new Order
        {
            UserId = group.OrganizerId,
            RestaurantId = group.RestaurantId,
            GroupOrderId = group.Id,
            DeliveryAddress = group.DeliveryAddress,
            ItemsTotal = paid.Sum(m => m.PaidAmount - m.PaidDeliveryShare),
            DeliveryFee = paid.Sum(m => m.PaidDeliveryShare),
            Total = paid.Sum(m => m.PaidAmount),
            CreatedAt = now,
            Items = paid.SelectMany(m => m.Items.Select(i => new OrderItem
            {
                DishId = i.DishId,
                Name = i.Dish?.Name ?? "",
                Price = i.Dish?.Price ?? 0,
                Quantity = i.Quantity,
                MemberName = m.DisplayName
            })).ToList()
        };
        _db.Orders.Add(order);
        group.Status = GroupStatus.Placed;
        await _db.SaveChangesAsync();

        foreach (var m in paid.Where(m => !m.IsOrganizer))
            NotificationService.Notify(_db, m.UserId,
                $"Групове замовлення «{group.Name}» передано в заклад", "success", $"/orders/{order.Id}");
        foreach (var m in unpaid)
            NotificationService.Notify(_db, m.UserId,
                $"Ви не встигли оплатити — ваші страви не увійшли в замовлення «{group.Name}»", "warning", $"/g/{group.Code}");
        await _db.SaveChangesAsync();

        return StatusCode(StatusCodes.Status201Created, new IdDto(order.Id));
    }

    // ---------- допоміжні методи ----------

    private async Task<GroupOrder> LoadAsync(string code)
    {
        var normalized = (code ?? "").Trim().ToUpperInvariant();
        return await _db.GroupOrders
            .Include(g => g.Restaurant).ThenInclude(r => r!.Dishes)
            .Include(g => g.Members).ThenInclude(m => m.Items).ThenInclude(i => i.Dish)
            .FirstOrDefaultAsync(g => g.Code == normalized)
            ?? throw ApiException.NotFound("Групу не знайдено. Перевірте посилання.");
    }

    private async Task<GroupDto> ToDtoAsync(GroupOrder group, User user)
    {
        int? orderId = null;
        if (group.Status == GroupStatus.Placed)
            orderId = (await _db.Orders.FirstOrDefaultAsync(o => o.GroupOrderId == group.Id))?.Id;
        return Mapper.ToDto(group, user, DateTime.UtcNow, orderId);
    }

    private static void RequireCollecting(GroupOrder group)
    {
        if (group.Status == GroupStatus.Placed)
            throw ApiException.Conflict("Замовлення вже оформлено");
    }

    private static void RequireOrganizer(GroupOrder group, User user)
    {
        if (group.OrganizerId != user.Id)
            throw ApiException.Forbidden("Це може зробити лише організатор групи");
    }

    /// <summary>Учасник, який ще може змінювати кошик і платити.</summary>
    private static GroupMember RequireEditableMember(GroupOrder group, User user)
    {
        var member = group.Members.FirstOrDefault(m => m.UserId == user.Id)
            ?? throw ApiException.Forbidden("Спочатку приєднайтеся до групи");
        RequireCollecting(group);
        if (group.IsDeadlinePassed(DateTime.UtcNow))
            throw ApiException.Conflict("Збір замовлень завершено — змінювати кошик і платити вже не можна");
        if (member.Status == PaymentStatus.Paid)
            throw ApiException.Conflict("Ви вже оплатили свою частину — змінити страви не можна");
        return member;
    }

    private async Task<string> GenerateCodeAsync()
    {
        while (true)
        {
            var chars = new char[6];
            for (var i = 0; i < chars.Length; i++)
                chars[i] = CodeAlphabet[Random.Shared.Next(CodeAlphabet.Length)];
            var code = new string(chars);
            if (!await _db.GroupOrders.AnyAsync(g => g.Code == code)) return code;
        }
    }
}
