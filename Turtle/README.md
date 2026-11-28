# Turtle — доставка їжі з груповим замовленням

Вебсайт сервісу доставки (на кшталт Glovo) з функцією **групового замовлення**: організатор створює групу,
друзі приєднуються за посиланням, кожен додає свої страви й оплачує свою частину.

- **Бекенд:** C# / ASP.NET Core 8 Web API
- **База даних:** SQLite через Entity Framework Core 8 (файл `turtle.db` створюється сам)
- **Фронтенд:** HTML + CSS + JavaScript (ES-модулі, без збирання), лежить у `Turtle.Api/wwwroot`

## Як запустити

Потрібен **.NET 8 SDK** — https://dotnet.microsoft.com/download/dotnet/8.0

**Visual Studio / Rider:** відкрити `Turtle.sln` → запустити профіль **Turtle** (F5).

**Термінал:**
```bash
cd Turtle.Api
dotnet run
```
Відкрити http://localhost:5080

Під час першого запуску NuGet завантажить пакет EF Core, а база `turtle.db` створиться й заповниться
закладами та меню. Щоб скинути всі дані — зупиніть сервер і видаліть `Turtle.Api/turtle.db`.

## Як показати групове замовлення

1. У звичайному вікні браузера відкрийте заклад (наприклад, Піцерія «Craft Pizza») → **Замовити разом**.
2. Вкажіть назву групи, дедлайн, спосіб поділу доставки → скопіюйте посилання-запрошення.
3. Відкрийте посилання в **режимі інкогніто** або іншому браузері — це буде «друг». Введіть ім’я, додайте страви.
4. Кожен оплачує свою частину. Організатор бачить статуси в реальному часі й оформлює замовлення,
   коли всі оплатили. Далі — відстеження доставки.

Кожен браузер отримує власного користувача автоматично (токен у `localStorage`), реєстрація не потрібна.

### Демо-дані
| Що | Значення |
|---|---|
| Картка з успішною оплатою | •••• 4417 |
| Картка, яку банк відхиляє | •••• 0002 (щоб показати помилку оплати) |
| Відстеження замовлення | прискорене: ~15 с → готується, ~40 с → у дорозі, ~75 с → доставлено |
| Нагадування | вручну (не частіше 1 разу на хвилину) або автоматично за 15 хв до дедлайну |
| Мін. сума замовлення | 200 ₴ |

## Структура

```
Turtle.sln
Turtle.Api/
  Program.cs              — налаштування сервера, БД, статичних файлів
  Models/                 — сутності БД: User, Address, Restaurant, Dish, GroupOrder,
                            GroupMember, CartItem, Order, OrderItem, Notification
  Data/                   — TurtleDbContext, SeedData (8 закладів із меню)
  Dtos/                   — моделі запитів і відповідей API
  Services/               — оплата (демо), поділ доставки, трекінг, сповіщення,
                            фонові нагадування, валідація, обробка помилок
  Controllers/            — REST API
  wwwroot/
    index.html
    css/                  — tokens.css (дизайн-токени з Figma), base, components, pages
    js/                   — app.js (маршрути), router, api, store, ui, modals, pages/*
    img/                  — фото закладів і страв, логотип
```

## API (коротко)

Усі запити (крім `POST /api/session`) передають заголовок `X-Turtle-Token`. Помилки — `{ "message": "…" }`.

| Метод | Шлях | Що робить |
|---|---|---|
| POST | /api/session | створити анонімного користувача, повертає токен |
| GET | /api/restaurants?q=&category=&fast=&free=&top=&group= | список закладів з фільтрами |
| GET | /api/restaurants/{slug} | заклад і меню |
| GET/PUT | /api/profile | профіль |
| POST | /api/profile/addresses | додати адресу |
| PUT | /api/profile/addresses/{id}/default | зробити основною |
| DELETE | /api/profile/addresses/{id} | видалити адресу |
| GET | /api/profile/orders, /api/profile/groups | історія замовлень і групи |
| POST | /api/orders | звичайне замовлення з оплатою |
| GET | /api/orders/{id} | деталі й етапи доставки |
| POST | /api/groups | створити групу |
| GET | /api/groups/{code} | стан групи |
| POST | /api/groups/{code}/join | приєднатися |
| PUT | /api/groups/{code}/cart | змінити кількість страви у своєму кошику |
| POST | /api/groups/{code}/pay | оплатити свою частину |
| POST | /api/groups/{code}/remind | нагадати тим, хто не оплатив |
| PUT | /api/groups/{code}/auto-remind | увімк./вимк. автонагадування |
| POST | /api/groups/{code}/leave | вийти з групи |
| POST | /api/groups/{code}/place | оформити замовлення (організатор) |
| GET | /api/notifications?afterId= | сповіщення |
| POST | /api/notifications/read | позначити прочитаними |

Приклади запитів — у `Turtle.Api/Turtle.Api.http` (можна виконувати прямо з Visual Studio / Rider).
