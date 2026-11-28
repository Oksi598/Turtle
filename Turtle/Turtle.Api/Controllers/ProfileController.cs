using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Turtle.Api.Data;
using Turtle.Api.Dtos;
using Turtle.Api.Models;
using Turtle.Api.Services;

namespace Turtle.Api.Controllers;

/// <summary>Профіль поточного користувача: дані, адреси, історія замовлень і груп.</summary>
[ApiController]
[Route("api/profile")]
public class ProfileController : ControllerBase
{
    private static readonly string[] AddressLabels = { "Дім", "Робота", "Друзі", "Інше" };

    private readonly TurtleDbContext _db;
    private readonly CurrentUserService _currentUser;

    public ProfileController(TurtleDbContext db, CurrentUserService currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    [HttpGet]
    public async Task<ProfileDto> Get()
    {
        var user = await _currentUser.GetAsync();
        return ToDto(user);
    }

    [HttpPut]
    public async Task<ProfileDto> Update(UpdateProfileRequest request)
    {
        var user = await _currentUser.GetAsync();

        if (request.Name != null)
            user.Name = Validation.PersonName(request.Name);

        if (request.Phone != null)
        {
            var phone = request.Phone.Trim();
            if (phone.Length > 0 && !Regex.IsMatch(phone, @"^\+?[0-9\s()\-]{10,18}$"))
                throw ApiException.BadRequest("Перевірте номер телефону, наприклад +380 67 123 45 67");
            user.Phone = phone;
        }

        if (request.Email != null)
        {
            var email = request.Email.Trim();
            if (email.Length > 0 && !Regex.IsMatch(email, @"^[^@\s]+@[^@\s]+\.[^@\s]+$"))
                throw ApiException.BadRequest("Перевірте email, наприклад name@gmail.com");
            user.Email = email;
        }

        await _db.SaveChangesAsync();
        return ToDto(user);
    }

    [HttpPost("addresses")]
    public async Task<ActionResult<AddressDto>> AddAddress(AddAddressRequest request)
    {
        var user = await _currentUser.GetAsync();

        var street = (request.Street ?? "").Trim();
        if (street.Length == 0)
            throw ApiException.BadRequest("Введіть вулицю й номер будинку");
        if (!street.Any(char.IsDigit))
            throw ApiException.BadRequest("Додайте номер будинку, щоб кур’єр знайшов вас");
        if (street.Length < 5 || street.Length > 120)
            throw ApiException.BadRequest("Адреса має містити від 5 до 120 символів");

        var note = (request.Note ?? "").Trim();
        if (note.Length > 120)
            throw ApiException.BadRequest("Коментар кур’єру — не довше 120 символів");

        var label = AddressLabels.Contains(request.Label) ? request.Label : "Інше";
        var makeDefault = request.MakeDefault || user.Addresses.Count == 0;
        if (makeDefault)
            foreach (var a in user.Addresses) a.IsDefault = false;

        var address = new Address { UserId = user.Id, Label = label, Street = street, Note = note, IsDefault = makeDefault };
        _db.Addresses.Add(address);
        await _db.SaveChangesAsync();

        return StatusCode(StatusCodes.Status201Created, Mapper.ToDto(address));
    }

    [HttpPut("addresses/{id:int}/default")]
    public async Task<ProfileDto> SetDefaultAddress(int id)
    {
        var user = await _currentUser.GetAsync();
        var address = user.Addresses.FirstOrDefault(a => a.Id == id) ?? throw ApiException.NotFound("Адресу не знайдено");

        foreach (var a in user.Addresses) a.IsDefault = a.Id == address.Id;
        await _db.SaveChangesAsync();
        return ToDto(user);
    }

    [HttpDelete("addresses/{id:int}")]
    public async Task<ProfileDto> DeleteAddress(int id)
    {
        var user = await _currentUser.GetAsync();
        var address = user.Addresses.FirstOrDefault(a => a.Id == id) ?? throw ApiException.NotFound("Адресу не знайдено");

        var wasDefault = address.IsDefault;
        _db.Addresses.Remove(address);
        user.Addresses.Remove(address);
        if (wasDefault && user.Addresses.Count > 0)
            user.Addresses[0].IsDefault = true;

        await _db.SaveChangesAsync();
        return ToDto(user);
    }

    /// <summary>Історія: особисті замовлення та групові, у яких користувач брав участь.</summary>
    [HttpGet("orders")]
    public async Task<List<OrderSummaryDto>> Orders()
    {
        var user = await _currentUser.GetAsync();
        var now = DateTime.UtcNow;

        var myMemberships = await _db.GroupMembers.Where(m => m.UserId == user.Id).ToListAsync();
        var groupIds = myMemberships.Select(m => m.GroupOrderId).ToList();

        var orders = await _db.Orders
            .Include(o => o.Restaurant)
            .Include(o => o.Items)
            .Where(o => o.UserId == user.Id || (o.GroupOrderId != null && groupIds.Contains(o.GroupOrderId.Value)))
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync();

        var result = new List<OrderSummaryDto>();
        foreach (var o in orders)
        {
            var isGroup = o.GroupOrderId != null;
            var membersCount = isGroup ? o.Items.Select(i => i.MemberName).Distinct().Count() : 1;

            var myTotal = o.Total;
            var membership = isGroup ? myMemberships.FirstOrDefault(m => m.GroupOrderId == o.GroupOrderId) : null;
            if (membership != null) myTotal = membership.PaidAmount;

            // Учасник, який не встиг оплатити, бачить групу, але не замовлення
            if (isGroup && membership != null && membership.Status != PaymentStatus.Paid) continue;

            result.Add(new OrderSummaryDto(o.Id, o.Restaurant?.Name ?? "", o.Restaurant?.ImageUrl ?? "",
                isGroup, membersCount, myTotal, Mapper.Utc(o.CreatedAt),
                OrderTracking.StepTitle(OrderTracking.CurrentStep(o.CreatedAt, now))));
        }
        return result;
    }

    /// <summary>Групові замовлення, у яких користувач є учасником.</summary>
    [HttpGet("groups")]
    public async Task<List<MyGroupDto>> Groups()
    {
        var user = await _currentUser.GetAsync();
        var now = DateTime.UtcNow;

        var groupIds = await _db.GroupMembers.Where(m => m.UserId == user.Id).Select(m => m.GroupOrderId).ToListAsync();
        var groups = await _db.GroupOrders
            .Include(g => g.Restaurant)
            .Include(g => g.Members)
            .Where(g => groupIds.Contains(g.Id))
            .OrderByDescending(g => g.CreatedAt)
            .ToListAsync();

        return groups.Select(g =>
        {
            var me = g.Members.First(m => m.UserId == user.Id);
            var status = g.Status == GroupStatus.Placed ? "placed" : g.IsDeadlinePassed(now) ? "closed" : "collecting";
            return new MyGroupDto(g.Code, g.Name, g.Restaurant?.Name ?? "", g.Restaurant?.ImageUrl ?? "",
                Mapper.Utc(g.Deadline), status, g.Members.Count, me.IsOrganizer, me.Status == PaymentStatus.Paid);
        }).ToList();
    }

    private static ProfileDto ToDto(User user) => new(
        user.Name,
        user.Phone,
        user.Email,
        user.Addresses.OrderByDescending(a => a.IsDefault).ThenBy(a => a.Id).Select(Mapper.ToDto).ToList(),
        PaymentService.Cards);
}
