namespace Turtle.Api.Dtos;

// Відповіді API. Сутності бази назовні не віддаються — лише ці DTO.

public record SessionDto(string Token);

public record RestaurantDto(
    int Id,
    string Slug,
    string Name,
    string ImageUrl,
    double Rating,
    string DeliveryTime,
    int DeliveryFee,
    int MinOrder,
    IReadOnlyList<string> Categories,
    bool AllowsGroupOrders);

public record DishDto(int Id, string Name, string Description, int Price, string Category, string ImageUrl, bool IsPopular);

public record RestaurantDetailDto(RestaurantDto Restaurant, IReadOnlyList<string> Tabs, IReadOnlyList<DishDto> Dishes);

public record AddressDto(int Id, string Label, string Street, string Note, bool IsDefault);

public record CardDto(string Last4, string Brand, string Label);

public record ProfileDto(string Name, string Phone, string Email, IReadOnlyList<AddressDto> Addresses, IReadOnlyList<CardDto> Cards);

public record CartLineDto(int DishId, string Name, int Price, int Quantity, string ImageUrl);

public record MemberDto(
    int Id,
    string Name,
    bool IsOrganizer,
    bool IsMe,
    // paid — оплачено, waiting — очікує, unpaid — не оплатив вчасно або отримав нагадування
    string Status,
    IReadOnlyList<CartLineDto> Items,
    int ItemsTotal,
    int DeliveryShare,
    int Total);

public record GroupDto(
    string Code,
    string Name,
    RestaurantDto Restaurant,
    string DeliveryAddress,
    DateTime Deadline,
    bool IsDeadlinePassed,
    string Status,
    bool SplitDeliveryEqually,
    bool AutoRemind,
    string OrganizerName,
    bool IsOrganizer,
    int? MyMemberId,
    IReadOnlyList<MemberDto> Members,
    int ItemsTotal,
    int DeliveryFee,
    int Total,
    int PaidCount,
    int PayersCount,
    bool CanPlace,
    string PlaceHint,
    int? OrderId);

public record MyGroupDto(
    string Code,
    string Name,
    string RestaurantName,
    string RestaurantImage,
    DateTime Deadline,
    string Status,
    int MembersCount,
    bool IsOrganizer,
    bool IPaid);

public record OrderItemDto(string Name, int Price, int Quantity, string MemberName);

// State: done — етап пройдено, current — поточний, next — ще попереду
public record TrackStepDto(string Title, DateTime? At, string State);

public record OrderSummaryDto(
    int Id,
    string RestaurantName,
    string RestaurantImage,
    bool IsGroup,
    int MembersCount,
    int Total,
    DateTime CreatedAt,
    string StatusText);

public record OrderDetailDto(
    int Id,
    RestaurantDto Restaurant,
    bool IsGroup,
    string? GroupCode,
    string DeliveryAddress,
    IReadOnlyList<OrderItemDto> Items,
    int ItemsTotal,
    int DeliveryFee,
    int Total,
    DateTime CreatedAt,
    int Step,
    IReadOnlyList<TrackStepDto> Steps,
    IReadOnlyList<MemberDto> Members);

public record NotificationDto(int Id, string Text, string Kind, string Link, DateTime CreatedAt, bool IsRead);

public record NotificationsDto(IReadOnlyList<NotificationDto> Items, int UnreadCount);

public record IdDto(int Id);

public record CodeDto(string Code);

public record ErrorDto(string Message);
