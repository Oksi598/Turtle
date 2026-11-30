namespace Turtle.Api.Dtos;


public record UpdateProfileRequest(string? Name, string? Phone, string? Email);

public record AddAddressRequest(string Label, string Street, string? Note, bool MakeDefault);

public record OrderLineRequest(int DishId, int Quantity);

public record CreateOrderRequest(string RestaurantSlug, List<OrderLineRequest> Items, int AddressId, string CardLast4);

public record CreateGroupRequest(
    string RestaurantSlug,
    string Name,
    int DeadlineMinutes,
    bool SplitDeliveryEqually,
    bool AutoRemind,
    string? DisplayName,
    List<OrderLineRequest>? Items);

public record JoinGroupRequest(string DisplayName);

public record SetCartItemRequest(int DishId, int Quantity);

public record PayRequest(string CardLast4);

public record SetAutoRemindRequest(bool Enabled);
