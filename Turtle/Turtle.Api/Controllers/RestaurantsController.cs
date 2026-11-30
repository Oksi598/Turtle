using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Turtle.Api.Data;
using Turtle.Api.Dtos;
using Turtle.Api.Services;

namespace Turtle.Api.Controllers;

[ApiController]
[Route("api/restaurants")]
public class RestaurantsController : ControllerBase
{
    private readonly TurtleDbContext _db;

    public RestaurantsController(TurtleDbContext db) => _db = db;

    
    [HttpGet]
    public async Task<List<RestaurantDto>> GetAll(
        [FromQuery] string? q, [FromQuery] string? category,
        [FromQuery] bool fast = false, [FromQuery] bool free = false,
        [FromQuery] bool top = false, [FromQuery] bool group = false)
    {
        var restaurants = await _db.Restaurants.Include(r => r.Dishes).OrderBy(r => r.Id).ToListAsync();

        IEnumerable<Models.Restaurant> query = restaurants;

        if (!string.IsNullOrWhiteSpace(q))
        {
            var term = q.Trim().ToLowerInvariant();
            query = query.Where(r =>
                r.Name.ToLowerInvariant().Contains(term) ||
                r.Categories.ToLowerInvariant().Contains(term) ||
                r.Dishes.Any(d => d.Name.ToLowerInvariant().Contains(term)));
        }

        if (!string.IsNullOrWhiteSpace(category))
            query = query.Where(r => r.CategoryList.Contains(category.Trim()));

        if (fast) query = query.Where(r => r.DeliveryMinutesTo <= 30);
        if (free) query = query.Where(r => r.DeliveryFee == 0);
        if (top) query = query.Where(r => r.Rating >= 4.6);
        if (group) query = query.Where(r => r.AllowsGroupOrders);

        return query.Select(Mapper.ToDto).ToList();
    }

    [HttpGet("{slug}")]
    public async Task<RestaurantDetailDto> Get(string slug)
    {
        var restaurant = await _db.Restaurants
            .Include(r => r.Dishes)
            .FirstOrDefaultAsync(r => r.Slug == slug)
            ?? throw ApiException.NotFound("Заклад не знайдено");

        var dishes = restaurant.Dishes.OrderBy(d => d.Id).ToList();
        var tabs = new List<string> { "Популярне" };
        tabs.AddRange(dishes.Select(d => d.Category).Distinct());

        return new RestaurantDetailDto(Mapper.ToDto(restaurant), tabs, dishes.Select(Mapper.ToDto).ToList());
    }
}
