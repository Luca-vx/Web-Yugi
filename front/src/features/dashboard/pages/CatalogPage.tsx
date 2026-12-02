import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { ApiError } from '../../../lib/api/client';
import { authApi, cardsApi, favoritesApi } from '../../../lib/api/endpoints';
import type { CardDto, UserDto } from '../../../types/api';
import { AppShell } from '../components/AppShell';
import { CardDetailsDialog } from '../components/CardDetailsDialog';
import { CatalogCard } from '../components/CatalogCard';

const attributes = ['Dark', 'Light', 'Earth', 'Water', 'Fire', 'Wind', 'Divine'];
const races = [
  'Aqua',
  'Beast',
  'BeastWarrior',
  'CreatorGod',
  'Cyberse',
  'Dinosaur',
  'DivineBeast',
  'Dragon',
  'Fairy',
  'Fiend',
  'Fish',
  'Illusion',
  'Insect',
  'Machine',
  'Plant',
  'Psychic',
  'Pyro',
  'Reptile',
  'Rock',
  'SeaSerpent',
  'Spellcaster',
  'Thunder',
  'Warrior',
  'WingedBeast',
  'Wyrm',
  'Zombie',
];

export function CatalogPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<UserDto | null>(null);
  const [cards, setCards] = useState<CardDto[]>([]);
  const [selectedCard, setSelectedCard] = useState<CardDto | null>(null);
  const [favoriteIds, setFavoriteIds] = useState<Set<number>>(new Set());
  const [favoriteBusyIds, setFavoriteBusyIds] = useState<Set<number>>(new Set());
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [favoritesLoading, setFavoritesLoading] = useState(true);
  const [favoritesLoadError, setFavoritesLoadError] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    type: '',
    attribute: '',
    monsterRace: '',
    minAttack: '',
    maxAttack: '',
    minDefense: '',
    maxDefense: '',
    minLevel: '',
    maxLevel: '',
    archetype: '',
    rarity: '',
    description: '',
  });
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [catalogError, setCatalogError] = useState('');
  const [actionError, setActionError] = useState('');
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    let active = true;
    authApi
      .me()
      .then((current) => {
        if (active) setUser(current);
      })
      .catch((reason) => {
        if (!active) return;
        if (reason instanceof ApiError && reason.status === 401)
          navigate('/login', { replace: true });
        else
          setAuthError(
            reason instanceof Error ? reason.message : 'Não foi possível validar sua sessão.',
          );
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, [navigate]);
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setCatalogError('');
      cardsApi
        .list(filters)
        .then((result) => {
          if (active) setCards(result);
        })
        .catch((reason) => {
          if (active)
            setCatalogError(
              reason instanceof Error ? reason.message : 'Não foi possível carregar o catálogo.',
            );
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 180);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [filters]);
  useEffect(() => {
    let active = true;
    favoritesApi
      .list()
      .then((items) => {
        if (active) setFavoriteIds(new Set(items.map((item) => item.id)));
      })
      .catch((reason) => {
        if (!active) return;
        const message =
          reason instanceof Error
            ? `Não foi possível carregar seus favoritos: ${reason.message}`
            : 'Não foi possível carregar seus favoritos.';
        setFavoritesLoadError(message);
        setActionError(message);
      })
      .finally(() => {
        if (active) setFavoritesLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function update(key: keyof typeof filters, value: string) {
    setFilters((current) => ({ ...current, [key]: value }));
  }
  const visibleCards = favoritesOnly ? cards.filter((card) => favoriteIds.has(card.id)) : cards;
  const activeAdvancedFilterCount = Object.entries(filters).filter(
    ([key, value]) => key !== 'search' && Boolean(value.trim()),
  ).length;
  async function toggleFavorite(card: CardDto) {
    if (favoriteBusyIds.has(card.id)) return;
    const wasFavorite = favoriteIds.has(card.id);
    setFavoriteBusyIds((current) => new Set(current).add(card.id));
    setFavoriteIds((current) => {
      const next = new Set(current);
      wasFavorite ? next.delete(card.id) : next.add(card.id);
      return next;
    });
    try {
      await (wasFavorite ? favoritesApi.remove(card.id) : favoritesApi.add(card.id));
    } catch (reason) {
      setFavoriteIds((current) => {
        const next = new Set(current);
        wasFavorite ? next.add(card.id) : next.delete(card.id);
        return next;
      });
      setActionError(
        reason instanceof Error ? reason.message : 'Não foi possível atualizar favoritos.',
      );
    } finally {
      setFavoriteBusyIds((current) => {
        const next = new Set(current);
        next.delete(card.id);
        return next;
      });
    }
  }

  if (authLoading)
    return (
      <main className="dashboard-loading" role="status" aria-live="polite">
        <p>Validando sua sessão…</p>
      </main>
    );
  if (!user)
    return (
      <main className="dashboard-loading">
        <p role="alert">{authError || 'Não foi possível abrir o catálogo.'}</p>
        <Link className="button button-primary" to="/login">
          Ir para o login
        </Link>
      </main>
    );
  return (
    <AppShell title="Catálogo de cartas" userName={user.name} isAdmin={user.isAdmin}>
      <section className="catalog-page-heading">
        <div>
          <span className="eyebrow">BIBLIOTECA DE CARTAS</span>
          <h1>Catálogo de cartas</h1>
          <p className="muted">Pesquise e refine as cartas cadastradas na plataforma.</p>
        </div>
        <div className="catalog-heading-actions">
          {user.isAdmin && (
            <Link className="button button-primary" to="/admin/cards?new=1">
              ＋ Cadastrar carta
            </Link>
          )}
          <span className="count-pill">{visibleCards.length} cartas</span>
        </div>
      </section>
      <section className="panel catalog-browser">
        <div className="catalog-primary-filters">
          <label className="catalog-search">
            <span>Pesquisar por nome</span>
            <input
              value={filters.search}
              onChange={(e) => update('search', e.target.value)}
              placeholder="Ex.: Dragão Branco de Olhos Azuis"
            />
          </label>
          <label className="favorite-only-filter">
            <input
              type="checkbox"
              checked={favoritesOnly}
              onChange={(event) => setFavoritesOnly(event.target.checked)}
              disabled={favoritesLoading || Boolean(favoritesLoadError)}
            />
            <span>Mostrar somente cartas favoritas</span>
          </label>
        </div>
        <details className="catalog-extra-filter-disclosure">
          <summary>
            <span>Outros filtros</span>
            {activeAdvancedFilterCount > 0 && (
              <span className="active-filter-count">
                {activeAdvancedFilterCount} ativo{activeAdvancedFilterCount === 1 ? '' : 's'}
              </span>
            )}
          </summary>
          <div className="catalog-filter-grid catalog-extra-filters">
            <label>
              <span>Tipo</span>
              <select value={filters.type} onChange={(e) => update('type', e.target.value)}>
                <option value="">Todos</option>
                {['Monster', 'Spell', 'Trap'].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Atributo</span>
              <select
                value={filters.attribute}
                onChange={(e) => update('attribute', e.target.value)}
              >
                <option value="">Todos</option>
                {attributes.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Raça</span>
              <select
                value={filters.monsterRace}
                onChange={(e) => update('monsterRace', e.target.value)}
              >
                <option value="">Todas</option>
                {races.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            {(
              [
                'minAttack',
                'maxAttack',
                'minDefense',
                'maxDefense',
                'minLevel',
                'maxLevel',
              ] as const
            ).map((key) => (
              <label key={key}>
                <span>
                  {
                    {
                      minAttack: 'ATK mínimo',
                      maxAttack: 'ATK máximo',
                      minDefense: 'DEF mínimo',
                      maxDefense: 'DEF máximo',
                      minLevel: 'Nível mínimo',
                      maxLevel: 'Nível máximo',
                    }[key]
                  }
                </span>
                <input
                  type="number"
                  min="0"
                  value={filters[key]}
                  onChange={(e) => update(key, e.target.value)}
                />
              </label>
            ))}
            <label>
              <span>Arquétipo</span>
              <input
                value={filters.archetype}
                onChange={(e) => update('archetype', e.target.value)}
                placeholder="Qualquer arquétipo"
              />
            </label>
            <label>
              <span>Raridade</span>
              <input
                value={filters.rarity}
                onChange={(e) => update('rarity', e.target.value)}
                placeholder="Qualquer raridade"
              />
            </label>
            <label>
              <span>Texto da descrição</span>
              <input
                value={filters.description}
                onChange={(e) => update('description', e.target.value)}
                placeholder="Pesquisar descrição"
              />
            </label>
          </div>
        </details>
      </section>
      {actionError && (
        <p className="dashboard-error" role="alert">
          {actionError}
        </p>
      )}
      <section
        className="catalog-results"
        aria-live="polite"
        aria-busy={loading || (favoritesOnly && favoritesLoading)}
      >
        {loading ? (
          <div className="empty-state" role="status">
            Buscando cartas…
          </div>
        ) : catalogError ? (
          <div className="panel empty-state" role="alert">
            {catalogError}
            <button
              type="button"
              className="button button-secondary"
              onClick={() => setFilters((current) => ({ ...current }))}
            >
              Tentar novamente
            </button>
          </div>
        ) : favoritesOnly && favoritesLoading ? (
          <div className="empty-state" role="status">
            Carregando suas cartas favoritas…
          </div>
        ) : visibleCards.length ? (
          <div className="catalog-results-grid">
            {visibleCards.map((card) => (
              <CatalogCard
                key={card.id}
                card={card}
                favorite={favoriteIds.has(card.id)}
                favoriteBusy={favoriteBusyIds.has(card.id)}
                onToggleFavorite={toggleFavorite}
                onShowDetails={setSelectedCard}
              />
            ))}
          </div>
        ) : (
          <div className="panel empty-state">
            {favoritesOnly
              ? 'Você ainda não tem cartas favoritas no catálogo.'
              : 'Nenhuma carta encontrada com esses filtros.'}
          </div>
        )}
      </section>
      <CardDetailsDialog card={selectedCard} onClose={() => setSelectedCard(null)} />
    </AppShell>
  );
}
