using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Turtle.Api.Data;
using Turtle.Api.Dtos;
using Turtle.Api.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<TurtleDbContext>(options =>
    options.UseSqlite(builder.Configuration.GetConnectionString("Turtle")));

builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<CurrentUserService>();
builder.Services.AddHostedService<ReminderService>();

builder.Services.AddControllers()
    .AddJsonOptions(o => o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<TurtleDbContext>();
    db.Database.EnsureCreated();
    SeedData.EnsureSeeded(db);
}

app.UseMiddleware<ApiExceptionMiddleware>();

app.UseDefaultFiles();
app.UseStaticFiles();

app.MapControllers();

app.MapFallback("/api/{**rest}", () =>
    Results.NotFound(new ErrorDto("Метод API не знайдено")));

app.MapFallbackToFile("index.html");

app.Run();
