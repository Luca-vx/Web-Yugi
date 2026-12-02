import { useState } from 'react';

import type { CardDto } from '../../../types/api';

interface CatalogCardProps {
  card: CardDto;
  favorite?: boolean;
  favoriteBusy?: boolean;
  onToggleFavorite?: (card: CardDto) => void;
  onShowDetails?: (card: CardDto) => void;
}

export function getImagePath(imageUrl?: string | null) {
  if (!imageUrl) return null;
  // Compatibilidade com imagens antigas servidas pelo backend.
  if (imageUrl.startsWith('/uploads/')) return imageUrl;
  try {
    const parsed = new URL(imageUrl);
    if (parsed.pathname.startsWith('/uploads/')) return `${parsed.pathname}${parsed.search}`;
    return parsed.protocol === 'https:' && parsed.hostname === 'res.cloudinary.com'
      ? parsed.href
      : null;
  } catch {
    return null;
  }
}

export function CatalogCard({
  card,
  favorite,
  favoriteBusy = false,
  onToggleFavorite,
  onShowDetails,
}: CatalogCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const imagePath = getImagePath(card.imageUrl);
  const cardContents = (
    <>
      <span className={`card-art ${!imagePath || imageFailed ? 'card-art-placeholder' : ''}`}>
        {imagePath && !imageFailed ? (
          <img
            src={imagePath}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <span className="card-art-fallback" aria-hidden="true">
            ▧
          </span>
        )}
      </span>
      <span className="catalog-card-top">
        <span className="catalog-card-name" title={card.name}>
          {card.name}
        </span>
        <span className="type-tag">{card.type}</span>
      </span>
      <span className="catalog-card-summary">{card.description}</span>
      {onShowDetails && (
        <span className="catalog-card-detail-hint">
          Ver detalhes <span aria-hidden="true">↗</span>
        </span>
      )}
    </>
  );

  return (
    <article className="catalog-card">
      {onShowDetails ? (
        <button
          type="button"
          className="catalog-card-open"
          onClick={() => onShowDetails(card)}
          aria-label={`Ver todas as informações de ${card.name}`}
        >
          {cardContents}
        </button>
      ) : (
        <div className="catalog-card-open">{cardContents}</div>
      )}
      {onToggleFavorite && (
        <button
          type="button"
          className={`favorite-toggle ${favorite ? 'is-favorite' : ''}`}
          onClick={() => onToggleFavorite(card)}
          disabled={favoriteBusy}
          aria-label={favorite ? `Remover ${card.name} dos favoritos` : `Favoritar ${card.name}`}
          aria-pressed={favorite}
        >
          {favoriteBusy ? 'Atualizando…' : `♥ ${favorite ? 'Favorita' : 'Favoritar'}`}
        </button>
      )}
    </article>
  );
}
