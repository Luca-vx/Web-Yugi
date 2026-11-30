using WebYugi.DTOs;
using WebYugi.Exceptions;
using WebYugi.Model;
using WebYugi.Repositories;

namespace WebYugi.Services;

public sealed class FavoriteService(IFavoriteRepository repository)
{
    public async Task<IReadOnlyList<CardDto>> GetAllAsync(int userId, CancellationToken cancellationToken)
    {
        var cards = await repository.GetCardsAsync(userId, cancellationToken);
        return cards.Select(CardDto.FromEntity).ToArray();
    }

    public async Task AddAsync(int userId, int cardId, CancellationToken cancellationToken)
    {
        if (!await repository.CardExistsAsync(cardId, cancellationToken))
            throw new ApplicationErrorException(ApplicationErrorKind.NotFound, "A carta não existe no catálogo.");
        if (await repository.GetAsync(userId, cardId, cancellationToken) is not null) return;

        repository.Add(new UserFavoriteCard { UserId = userId, CardId = cardId });
        await repository.SaveChangesAsync(cancellationToken);
    }

    public async Task RemoveAsync(int userId, int cardId, CancellationToken cancellationToken)
    {
        var favorite = await repository.GetAsync(userId, cardId, cancellationToken);
        if (favorite is null) return;
        repository.Remove(favorite);
        await repository.SaveChangesAsync(cancellationToken);
    }
}
