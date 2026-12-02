import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { ApiError } from '../../../lib/api/client';
import { authApi, decksApi, favoritesApi } from '../../../lib/api/endpoints';
import type { CardDto, DeckDto, UserDto } from '../../../types/api';
import { AppShell } from '../components/AppShell';
import { CatalogCard } from '../components/CatalogCard';

export function DashboardPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<UserDto | null>(null);
  const [favorites, setFavorites] = useState<CardDto[]>([]);
  const [decks, setDecks] = useState<DeckDto[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const currentUser = await authApi.me();
        if (!active) return;
        setUser(currentUser);
        const [favoriteResult, deckResult] = await Promise.allSettled([
          favoritesApi.list(),
          decksApi.list(),
        ]);
        if (!active) return;
        if (favoriteResult.status === 'fulfilled') setFavorites(favoriteResult.value);
        if (deckResult.status === 'fulfilled') setDecks(deckResult.value);
        if (favoriteResult.status === 'rejected' || deckResult.status === 'rejected')
          setError('Algumas informações não puderam ser carregadas. Tente atualizar a página.');
      } catch (reason) {
        if (!active) return;
        if (reason instanceof ApiError && reason.status === 401)
          navigate('/login', { replace: true });
        else
          setError(
            reason instanceof Error
              ? reason.message
              : 'Não foi possível carregar sua página inicial.',
          );
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [navigate]);

  if (loading)
    return (
      <main className="dashboard-loading" role="status" aria-live="polite">
        <img className="loading-logo" src="/images/webyugi-logo.png" alt="" />
        <p>Carregando sua página inicial…</p>
      </main>
    );
  if (!user)
    return (
      <main className="dashboard-loading">
        <p role="alert">{error || 'Não foi possível validar sua sessão.'}</p>
        <Link className="button button-primary" to="/login">
          Ir para o login
        </Link>
      </main>
    );

  return (
    <AppShell title="Início" userName={user.name} isAdmin={user.isAdmin}>
      <section className="welcome-row">
        <div>
          <span className="eyebrow">CENTRAL DO DUELISTA</span>
          <h1>Olá, {user.name}.</h1>
          <p className="muted">Suas cartas favoritas e decks em um só lugar.</p>
        </div>
        <Link className="button button-primary" to="/decks">
          Montar deck <span>＋</span>
        </Link>
      </section>
      {error && (
        <p className="dashboard-error" role="alert">
          {error}{' '}
          <button
            type="button"
            className="button button-secondary"
            onClick={() => window.location.reload()}
          >
            Atualizar
          </button>
        </p>
      )}
      <section className="panel home-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">SEU ESPAÇO</span>
            <h2>Meus decks</h2>
            <p className="muted">Nome e quantidade de cartas em cada montagem.</p>
          </div>
          <Link className="text-link" to="/decks">
            Gerenciar decks ↗
          </Link>
        </div>
        {decks.length ? (
          <div className="home-deck-grid">
            {decks.map((deck) => (
              <Link className="home-deck-card" to="/decks" key={deck.id}>
                <span className="deck-symbol">✦</span>
                <span className="home-deck-name">{deck.name}</span>
                <strong>
                  {deck.cardCount} <small>cartas</small>
                </strong>
                <span className={`deck-validity ${deck.isValid ? 'valid' : 'incomplete'}`}>
                  {deck.isValid ? 'Deck válido' : 'Em montagem'}
                </span>
                <span className="deck-progress">
                  <i
                    style={{
                      width: `${Math.min((deck.cardCount / deck.maximumCardCount) * 100, 100)}%`,
                    }}
                  />
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            Você ainda não criou decks. <Link to="/decks">Crie seu primeiro deck ↗</Link>
          </div>
        )}
      </section>
      <section className="panel home-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">COLEÇÃO PESSOAL</span>
            <h2>Cartas favoritas</h2>
            <p className="muted">Acesse rapidamente as cartas que você marcou.</p>
          </div>
          <Link className="text-link" to="/catalogo">
            Explorar catálogo ↗
          </Link>
        </div>
        {favorites.length ? (
          <div className="card-grid">
            {favorites.slice(0, 8).map((card) => (
              <CatalogCard card={card} key={card.id} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            Você ainda não favoritou cartas.{' '}
            <Link to="/catalogo">Encontre cartas no catálogo ↗</Link>
          </div>
        )}
      </section>
    </AppShell>
  );
}
