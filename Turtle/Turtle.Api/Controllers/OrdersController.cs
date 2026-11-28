using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Turtle.Api.Data;
using Turtle.Api.Dtos;
using Turtle.Api.Models;
using Turtle.Api.Services;

namespace Turtle.Api.Controllers;

/// <summary>Особисті замовлення та відстеження будь-якого замовлення.</summary>
[ApiController]
[Route("api/orders")]
public class OrdersController : ControllerBase
{
    private readonly TurtleDbContext _db;
    private readonly CurrentUserService _currentUser;

    public OrdersController(TurtleDbContext db, CurrentUserService currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    /// <summary>Оформити й оплатити особисте замовлення.</summary>
    [HttpPost]
    public async Task<ActionResult<IdDto>> Create(CreateOrderRequest request)
    {
        var user = await _currentUser.GetAsync();

        var restaurant = await _db.Restaurants
            .Include(r => r.Dishes)
            .FirstOrDefaultAsync(r => r.Slug == request.RestaurantSlug)
            ?? throw ApiException.NotFound("Заклад не знайдено");

        if (request.Items == null || request.Items.Count == 0)
            throw ApiException.BadRequest("Кошик порожній: додайте страви");

        var address = user.Addresses.FirstOrDefault(a => a.Id == request.AddressId)
            ?? throw ApiException.BadRequest("Оберіть адресу доставки");

        var items = new List<OrderItem>();
        foreach (var line in request.Items)
        {
            var dish = restaurant.Dishes.FirstOrDefault(d => d.Id == line.DishId)
                ?? throw ApiException.BadRequest("Однієї зі страв уже немає в меню. Оновіть кошик.");
            items.Add(new OrderItem
            {
                DishId = dish.Id,
                Name = dish.Name,
                Price = dish.Price,
                Quantity = Validation.Quantity(line.Quantity, allowZero: false)
            });
        }

        var itemsTotal = items.Sum(i => i.Price * i.Quantity);
        if (itemsTotal < restaurant.MinOrder)
            throw ApiException.BadRequest(
                $"Мінімальне замовлення — {restaurant.MinOrder} ₴. Додайте страв ще на {restaurant.MinOrder - itemsTotal} ₴.");

        var total = itemsTotal + restaurant.DeliveryFee;
        PaymentService.Charge(request.CardLast4, total);

        var order = new Order
        {
            UserId = user.Id,
            RestaurantId = restaurant.Id,
            DeliveryAddress = address.FullText,
            ItemsTotal = itemsTotal,
            DeliveryFee = restaurant.DeliveryFee,
            Total = total,
            CardLast4 = request.CardLast4,
            CreatedAt = DateTime.UtcNow,
            Items = items
        };
        _db.Orders.Add(order);
        await _db.SaveChangesAsync();

        NotificationService.Notify(_db, user.Id,
            $"Оплату прийнято — замовлення в {restaurant.Name} передано в заклад", "success", $"/orders/{order.Id}");
        await _db.SaveChangesAsync();

        return StatusCode(StatusCodes.Status201Created, new IdDto(order.Id));
    }

    /// <summary>Деталі замовлення з етапами доставки.</summary>
    [HttpGet("{id:int}")]
    public async Task<OrderDetailDto> Get(int id)
    {
        var user = await _currentUser.GetAsync();
        var now = DateTime.UtcNow;

        var order = await _db.Orders
            .Include(o => o.Restaurant)
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.Id == id)
            ?? throw ApiException.NotFound("Замовлення не знайдено");

        GroupOrder? group = null;
        if (order.GroupOrderId != null)
        {
            group = await _db.GroupOrders
                .Include(g => g.Restaurant)
                .Include(g => g.Members).ThenInclude(m => m.Items).ThenInclude(i => i.Dish)
                .FirstOrDefaultAsync(g => g.Id == order.GroupOrderId);
        }

        var isMember = group?.Members.Any(m => m.UserId == user.Id) ?? false;
        if (order.UserId != user.Id && !isMember)
            throw ApiException.NotFound("Замовлення не знайдено");

        var members = group == null
            ? new List<MemberDto>()
            : Mapper.ToMemberDtos(group, user.Id, now).Where(m => m.Status == "paid").ToList();

        return new OrderDetailDto(
            order.Id,
            Mapper.ToDto(order.Restaurant!),
            group != null,
            group?.Code,
            order.DeliveryAddress,
            order.Items.OrderBy(i => i.Id).Select(i => new OrderItemDto(i.Name, i.Price, i.Quantity, i.MemberName)).ToList(),
            order.ItemsTotal,
            order.DeliveryFee,
            order.Total,
            Mapper.Utc(order.CreatedAt),
            OrderTracking.CurrentStep(order.CreatedAt, now),
            OrderTracking.Steps(order.CreatedAt, now),
            members);
    }
}
