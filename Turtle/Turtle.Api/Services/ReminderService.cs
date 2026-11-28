using Microsoft.EntityFrameworkCore;
using Turtle.Api.Data;
using Turtle.Api.Models;

namespace Turtle.Api.Services;

/// <summary>
/// Фонова служба: кожні 20 секунд перевіряє групові замовлення
/// й автоматично нагадує учасникам про оплату за 15 хвилин до дедлайну.
/// Так організатору не доводиться самому «вибивати» гроші з друзів.
/// </summary>
public class ReminderService : BackgroundService
{
    private static readonly TimeSpan Interval = TimeSpan.FromSeconds(20);
    private static readonly TimeSpan RemindBefore = TimeSpan.FromMinutes(15);

    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<ReminderService> _logger;

    public ReminderService(IServiceScopeFactory scopeFactory, ILogger<ReminderService> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await SendDueRemindersAsync(stoppingToken);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Не вдалося надіслати автоматичні нагадування");
            }

            try
            {
                await Task.Delay(Interval, stoppingToken);
            }
            catch (TaskCanceledException)
            {
                break;
            }
        }
    }

    private async Task SendDueRemindersAsync(CancellationToken ct)
    {
        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<TurtleDbContext>();

        var now = DateTime.UtcNow;
        var soon = now.Add(RemindBefore);

        var groups = await db.GroupOrders
            .Include(g => g.Members).ThenInclude(m => m.Items).ThenInclude(i => i.Dish)
            .Where(g => g.Status == GroupStatus.Collecting && g.AutoRemind && g.Deadline <= soon && g.Deadline > now)
            .ToListAsync(ct);

        foreach (var group in groups)
        {
            var toRemind = group.Members
                .Where(m => !m.IsOrganizer && m.Status != PaymentStatus.Paid && m.ItemsTotal > 0 && m.RemindedAt == null)
                .ToList();
            if (toRemind.Count == 0) continue;

            foreach (var member in toRemind)
            {
                member.RemindedAt = now;
                NotificationService.Notify(db, member.UserId,
                    $"Нагадування: скоро завершиться збір у групі «{group.Name}». Оплатіть свою частину.",
                    "warning", $"/g/{group.Code}");
            }

            NotificationService.Notify(db, group.OrganizerId,
                $"Автоматично нагадали про оплату: {string.Join(", ", toRemind.Select(m => m.DisplayName))}",
                "info", $"/g/{group.Code}");
        }

        await db.SaveChangesAsync(ct);
    }
}
