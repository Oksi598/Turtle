using Turtle.Api.Models;

namespace Turtle.Api.Data;

/// <summary>Початкові дані: заклади та їхні меню. Додаються, якщо база порожня.</summary>
public static class SeedData
{
    public static void EnsureSeeded(TurtleDbContext db)
    {
        if (db.Restaurants.Any()) return;

        db.Restaurants.AddRange(
            Restaurant("craft-pizza", "Піцерія «Craft Pizza»", "craft-pizza", 4.7, 25, 35, 39, "Піца,Напої", true,
                Dish("Піца «Маргарита»", "Томати, моцарела, базилік · 450 г", 245, "Піца", "margherita", true),
                Dish("Піца «Пепероні»", "Пепероні, моцарела, томати · 480 г", 265, "Піца", "pepperoni", true),
                Dish("Піца «4 сири»", "Моцарела, дорблю, пармезан · 470 г", 289, "Піца", "four-cheese", true),
                Dish("Салат «Цезар»", "Курка, романо, пармезан · 280 г", 179, "Салати", "caesar", false),
                Dish("Лимонад", "Лимон, м’ята · 0,5 л", 60, "Напої", "lemonade", false),
                Dish("Кола 0,5 л", "Газований напій", 45, "Напої", "cola", false)),

            Restaurant("sushi-master", "Sushi Master", "sushi-master", 4.8, 35, 45, 49, "Суші", true,
                Dish("Філадельфія рол", "Лосось, вершковий сир, огірок · 8 шт", 289, "Роли", "philadelphia", true),
                Dish("Каліфорнія рол", "Краб, авокадо, ікра тобіко · 8 шт", 249, "Роли", "california", true),
                Dish("Сет «Асорті»", "Нігірі, макі, сашимі · 32 шт", 690, "Сети", "sushi-set", true),
                Dish("Місо-суп", "Тофу, вакаме, зелена цибуля", 95, "Супи", "miso", false)),

            Restaurant("burger-club", "Burger Club", "burger-club", 4.5, 20, 30, 0, "Бургери", true,
                Dish("Чізбургер", "Яловичина, чедер, салат, томат", 189, "Бургери", "cheeseburger", true),
                Dish("Бургер з беконом", "Подвійна котлета, бекон, цибулеві кільця", 249, "Бургери", "bacon-burger", true),
                Dish("Картопля фрі", "Хрустка, з кетчупом", 79, "Закуски", "fries", true),
                Dish("Молочний шейк", "Ванільний, зі збитими вершками", 99, "Напої", "milkshake", false)),

            Restaurant("green-bowl", "Green Bowl", "green-bowl", 4.6, 30, 40, 29, "Здорова", false,
                Dish("Поке з лососем", "Рис, лосось, едамаме, манго", 285, "Боули", "poke", true),
                Dish("Боул з кіноа", "Кіноа, батат, нут, тахіні", 219, "Боули", "quinoa-bowl", true),
                Dish("Смузі-боул", "Ягоди, банан, гранола, ківі", 169, "Сніданки", "smoothie-bowl", true),
                Dish("Салат з куркою", "Курка, романо, пармезан · 280 г", 179, "Салати", "caesar", false)),

            Restaurant("pizza-day", "Pizza Day", "pizza-day", 4.6, 20, 30, 0, "Піца", true,
                Dish("Піца «Пепероні»", "Пепероні, моцарела · 8 шматків", 239, "Піца", "pizza-day", true),
                Dish("Піца «Сирна»", "Моцарела, дорблю, пармезан", 259, "Піца", "four-cheese", true),
                Dish("Лимонад", "Лимон, м’ята · 0,5 л", 55, "Напої", "lemonade", false),
                Dish("Кола 0,5 л", "Газований напій", 45, "Напої", "cola", false)),

            Restaurant("shawarma-1", "Шаурма №1", "shawarma", 4.3, 15, 25, 0, "Шаурма", false,
                Dish("Шаурма класична", "Курка, овочі, часниковий соус", 149, "Шаурма", "shawarma", true),
                Dish("Картопля фрі", "Хрустка, з кетчупом", 69, "Закуски", "fries", true),
                Dish("Кола 0,5 л", "Газований напій", 45, "Напої", "cola", false),
                Dish("Лимонад", "Лимон, м’ята · 0,5 л", 55, "Напої", "lemonade", false)),

            Restaurant("varenychna", "Варенична", "varenychna", 4.6, 35, 45, 29, "Українська", true,
                Dish("Вареники з картоплею", "Зі сметаною та кропом · 12 шт", 135, "Вареники", "varenychna", true),
                Dish("Салат з куркою", "Курка, романо, пармезан", 165, "Салати", "caesar", false),
                Dish("Лимонад", "Лимон, м’ята · 0,5 л", 55, "Напої", "lemonade", false)),

            Restaurant("coffee-cake", "Coffee & Cake", "coffee-cake", 4.9, 20, 30, 35, "Десерти,Напої", true,
                Dish("Капучино і полуничний торт", "Кава + шматочок торта", 145, "Десерти", "coffee-cake", true),
                Dish("Молочний шейк", "Ванільний, зі збитими вершками", 95, "Напої", "milkshake", true),
                Dish("Смузі-боул", "Ягоди, банан, гранола", 165, "Сніданки", "smoothie-bowl", false),
                Dish("Лимонад", "Лимон, м’ята · 0,5 л", 55, "Напої", "lemonade", false))
        );

        db.SaveChanges();
    }

    private static Restaurant Restaurant(string slug, string name, string image, double rating, int from, int to,
        int fee, string categories, bool allowsGroup, params Dish[] dishes) => new()
    {
        Slug = slug,
        Name = name,
        ImageUrl = $"/img/{image}.jpg",
        Rating = rating,
        DeliveryMinutesFrom = from,
        DeliveryMinutesTo = to,
        DeliveryFee = fee,
        MinOrder = 200,
        Categories = categories,
        AllowsGroupOrders = allowsGroup,
        Dishes = dishes.ToList()
    };

    private static Dish Dish(string name, string description, int price, string category, string image, bool popular) => new()
    {
        Name = name,
        Description = description,
        Price = price,
        Category = category,
        ImageUrl = $"/img/{image}.jpg",
        IsPopular = popular
    };
}
