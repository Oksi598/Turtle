using Microsoft.EntityFrameworkCore;
using Turtle.Api.Models;

namespace Turtle.Api.Data;

/// <summary>Контекст бази даних (EF Core + SQLite).</summary>
public class TurtleDbContext : DbContext
{
    public TurtleDbContext(DbContextOptions<TurtleDbContext> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<Address> Addresses => Set<Address>();
    public DbSet<Restaurant> Restaurants => Set<Restaurant>();
    public DbSet<Dish> Dishes => Set<Dish>();
    public DbSet<GroupOrder> GroupOrders => Set<GroupOrder>();
    public DbSet<GroupMember> GroupMembers => Set<GroupMember>();
    public DbSet<CartItem> CartItems => Set<CartItem>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();
    public DbSet<Notification> Notifications => Set<Notification>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>().HasIndex(u => u.Token).IsUnique();
        modelBuilder.Entity<Restaurant>().HasIndex(r => r.Slug).IsUnique();
        modelBuilder.Entity<GroupOrder>().HasIndex(g => g.Code).IsUnique();

        // Організатор групи — окремий зв’язок із User, без каскадного видалення
        modelBuilder.Entity<GroupOrder>()
            .HasOne(g => g.Organizer)
            .WithMany()
            .HasForeignKey(g => g.OrganizerId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<GroupMember>()
            .HasOne(m => m.User)
            .WithMany()
            .HasForeignKey(m => m.UserId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<GroupOrder>().Property(g => g.Status).HasConversion<string>();
        modelBuilder.Entity<GroupMember>().Property(m => m.Status).HasConversion<string>();
    }
}
