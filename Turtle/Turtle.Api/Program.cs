using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Turtle.Api.Data;
using Turtle.Api.Dtos;
using Turtle.Api.Services;

var builder = WebApplication.CreateBuilder(args);

// База даних SQLite: файл turtle.db поруч із проєктом
builder.Services.AddDbContext<TurtleDbContext>(options =>
    options.UseSqlite(builder.Configuration.GetConnectionString("Turtle")));

builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<CurrentUserService>();
builder.Services.AddHostedService<ReminderService>();

builder.Services.AddControllers()
    .AddJsonOptions(o => o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));

var app = builder.Build();

// Створюємо базу й заповнюємо закладами під час першого запуску
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<TurtleDbContext>();
    db.Database.EnsureCreated();
    SeedData.EnsureSeeded(db);
}

app.UseMiddleware<ApiExceptionMiddleware>();

// Фронтенд лежить у wwwroot і віддається тим самим сервером
app.UseDefaultFiles();
app.UseStaticFiles();

app.MapControllers();

// Невідомий метод API — JSON-помилка, а не сторінка сайту
app.MapFallback("/api/{**rest}", () =>
    Results.NotFound(new ErrorDto("Метод API не знайдено")));

// Будь-яка інша адреса (/r/craft-pizza, /g/AB12CD, /profile…) — це сторінка сайту
app.MapFallbackToFile("index.html");

app.Run();
