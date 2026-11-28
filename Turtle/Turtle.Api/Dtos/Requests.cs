namespace Turtle.Api.Dtos;

// Тіла запитів, які надсилає фронтенд.

public record UpdateProfileRequest(string? Name, string? Phone, string? Email);

public record AddAddressRequest(string Label, string Street, string? Note, bool MakeDefault);

public record OrderLineRequest(int DishId, int Quantity);

/// <summary>Особисте замовлення: страви з кошика браузера, адреса і картка.</summary>
public record CreateOrderRequest(string RestaurantSlug, List<OrderLineRequest> Items, int AddressId, string CardLast4);

/// <summary>Створення групового замовлення.</summary>
public record CreateGroupRequest(
    string RestaurantSlug,
    string Name,
    int DeadlineMinutes,
    bool SplitDeliveryEqually,
    bool AutoRemind,
    string? DisplayName,
    List<OrderLineRequest>? Items);

public record JoinGroupRequest(string DisplayName);

/// <summary>Встановити кількість страви в кошику учасника (0 — прибрати).</summary>
public record SetCartItemRequest(int DishId, int Quantity);

public record PayRequest(string CardLast4);

public record SetAutoRemindRequest(bool Enabled);
