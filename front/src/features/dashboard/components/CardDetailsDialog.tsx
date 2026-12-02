import { useEffect, useRef, useState } from 'react';

import type { CardDto } from '../../../types/api';
import { getImagePath } from './CatalogCard';

interface CardDetailsDialogProps {
  card: CardDto | null;
  onClose: () => void;
}

const labels: Record<string, string> = {
  Monster: 'Monstro',
  Spell: 'Magia',
  Trap: 'Armadilha',
  Dark: 'Trevas',
  Light: 'Luz',
  Earth: 'Terra',
  Water: 'Água',
  Fire: 'Fogo',
  Wind: 'Vento',
  Divine: 'Divino',
  BeastWarrior: 'Fera-Guerreira',
  CreatorGod: 'Deus Criador',
  DivineBeast: 'Besta Divina',
  SeaSerpent: 'Serpente Marinha',
  Spellcaster: 'Mago',
  WingedBeast: 'Fera Alada',
};

function display(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === '') return 'Não informado';
  return labels[String(value)] ?? String(value);
}

export function CardDetailsDialog({ card, onClose }: CardDetailsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (card && !dialog.open) dialog.showModal();
    if (!card && dialog.open) dialog.close();
  }, [card]);
  useEffect(() => {
    setImageFailed(false);
  }, [card?.id]);

  if (!card) return null;

  const imagePath = getImagePath(card.imageUrl);
  const details: [string, string | number | null | undefined][] = [
    ['Identificador', card.id],
    ['Tipo', card.type],
    ['Atributo', card.attribute],
    ['Raça', card.monsterRace],
    ['Nível', card.level],
    ['ATK', card.attack],
    ['DEF', card.defense],
    ['Arquétipo', card.archetype],
    ['Raridade', card.rarity],
  ];

  return (
    <dialog
      ref={dialogRef}
      className="card-details-dialog"
      aria-labelledby="card-details-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      <div className="card-details-content">
        <header className="card-details-header">
          <div>
            <span className="eyebrow">DETALHES DA CARTA</span>
            <h2 id="card-details-title">{card.name}</h2>
          </div>
          <button
            type="button"
            className="card-details-close"
            onClick={() => dialogRef.current?.close()}
            autoFocus
            aria-label={`Fechar informações de ${card.name}`}
          >
            ×
          </button>
        </header>
        <div className="card-details-body">
          <div className="card-details-art">
            {imagePath && !imageFailed ? (
              <img
                src={imagePath}
                alt={`Carta ${card.name}`}
                onError={() => setImageFailed(true)}
              />
            ) : (
              <span aria-hidden="true">▧</span>
            )}
          </div>
          <div className="card-details-information">
            <dl className="card-details-grid">
              {details.map(([label, value]) => (
                <div className="card-detail-item" key={label}>
                  <dt>{label}</dt>
                  <dd>{display(value)}</dd>
                </div>
              ))}
            </dl>
            <section className="card-description">
              <h3>Descrição</h3>
              <p>{display(card.description)}</p>
            </section>
          </div>
        </div>
        <footer className="card-details-footer">
          <span>Informações cadastradas no catálogo</span>
          <button
            type="button"
            className="button button-primary"
            onClick={() => dialogRef.current?.close()}
          >
            Fechar
          </button>
        </footer>
      </div>
    </dialog>
  );
}
