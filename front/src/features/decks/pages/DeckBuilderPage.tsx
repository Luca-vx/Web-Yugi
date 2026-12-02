import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { ApiError } from '../../../lib/api/client';
import { authApi, cardsApi, decksApi } from '../../../lib/api/endpoints';
import type { CardDto, DeckCardDto, DeckDto, UserDto } from '../../../types/api';
import { AppShell } from '../../dashboard/components/AppShell';

const types = ['Monster', 'Spell', 'Trap'];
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
const label = (value: string) => labels[value] ?? value;
const entryKey = (cardId: number) => String(cardId);
const entriesFrom = (deck: DeckDto): DeckCardDto[] => deck.cards.map((item) => ({ ...item }));
const totalOf = (entries: DeckCardDto[]) =>
  entries.reduce((total, entry) => total + entry.quantity, 0);

export function DeckBuilderPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<UserDto | null>(null);
  const [decks, setDecks] = useState<DeckDto[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [draftName, setDraftName] = useState('');
  const [draftCards, setDraftCards] = useState<DeckCardDto[]>([]);
  const [cards, setCards] = useState<CardDto[]>([]);
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [attribute, setAttribute] = useState('');
  const [monsterRace, setMonsterRace] = useState('');
  const [newDeckName, setNewDeckName] = useState('');
  const [loading, setLoading] = useState(true);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteConfirmationOpen, setDeleteConfirmationOpen] = useState(false);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);
  const cancelDeleteButtonRef = useRef<HTMLButtonElement>(null);

  const activeDeck = decks.find((deck) => deck.id === activeId) ?? null;
  const count = totalOf(draftCards);
  const dirty = Boolean(
    activeDeck &&
    (draftName.trim() !== activeDeck.name ||
      JSON.stringify([...draftCards].sort((a, b) => a.cardId - b.cardId)) !==
        JSON.stringify([...activeDeck.cards].sort((a, b) => a.cardId - b.cardId))),
  );

  useEffect(() => {
    const dialog = deleteDialogRef.current;
    if (!dialog) return;
    if (deleteConfirmationOpen && !dialog.open) {
      dialog.showModal();
      cancelDeleteButtonRef.current?.focus();
    }
    if (!deleteConfirmationOpen && dialog.open) dialog.close();
  }, [deleteConfirmationOpen]);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [currentUser, userDecks] = await Promise.all([authApi.me(), decksApi.list()]);
        if (!active) return;
        setUser(currentUser);
        setDecks(userDecks);
        if (userDecks.length) {
          setActiveId(userDecks[0].id);
          setDraftName(userDecks[0].name);
          setDraftCards(entriesFrom(userDecks[0]));
        }
      } catch (reason) {
        if (reason instanceof ApiError && reason.status === 401)
          navigate('/login', { replace: true });
        else if (active)
          setError(
            reason instanceof Error ? reason.message : 'Não foi possível carregar seus decks.',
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

  useEffect(() => {
    let active = true;
    setCatalogLoading(true);
    const timer = window.setTimeout(() => {
      void cardsApi
        .list({ search, type, attribute, monsterRace })
        .then((result) => {
          if (active) setCards(result);
        })
        .catch((reason) => {
          if (active)
            setError(
              reason instanceof Error ? reason.message : 'Não foi possível carregar o catálogo.',
            );
        })
        .finally(() => {
          if (active) setCatalogLoading(false);
        });
    }, 220);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [search, type, attribute, monsterRace]);

  function selectDeck(deck: DeckDto) {
    setActiveId(deck.id);
    setDraftName(deck.name);
    setDraftCards(entriesFrom(deck));
    setError('');
    setNotice('');
  }

  async function createDeck(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = newDeckName.trim();
    if (!name) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const created = await decksApi.create(name);
      setDecks((current) => [...current, created].sort((a, b) => a.name.localeCompare(b.name)));
      selectDeck(created);
      setNewDeckName('');
      setNotice('Deck criado. Adicione cartas do catálogo e salve as alterações.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível criar o deck.');
    } finally {
      setBusy(false);
    }
  }

  function addCard(card: CardDto) {
    setError('');
    setNotice('');
    if (count >= 60) {
      setError('O deck já atingiu o limite de 60 cartas.');
      return;
    }
    const copies = draftCards
      .filter((item) => item.cardId === card.id)
      .reduce((sum, item) => sum + item.quantity, 0);
    if (copies >= 3) {
      setError('O limite de três cópias desta carta por deck foi atingido.');
      return;
    }
    setDraftCards((current) => {
      const key = entryKey(card.id);
      const existing = current.find((item) => entryKey(item.cardId) === key);
      return existing
        ? current.map((item) =>
            entryKey(item.cardId) === key ? { ...item, quantity: item.quantity + 1 } : item,
          )
        : [...current, { cardId: card.id, name: card.name, imageUrl: card.imageUrl, quantity: 1 }];
    });
  }

  function adjustCard(item: DeckCardDto, delta: number) {
    if (delta > 0 && count >= 60) return;
    if (
      delta > 0 &&
      draftCards
        .filter((card) => card.cardId === item.cardId)
        .reduce((sum, card) => sum + card.quantity, 0) >= 3
    )
      return;
    const key = entryKey(item.cardId);
    setDraftCards((current) =>
      current.flatMap((card) => {
        if (entryKey(card.cardId) !== key) return [card];
        const quantity = card.quantity + delta;
        return quantity > 0 ? [{ ...card, quantity }] : [];
      }),
    );
    setError('');
    setNotice('');
  }

  async function saveChanges() {
    if (!activeDeck || !draftName.trim()) {
      setError('Informe um nome para o deck.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (draftName.trim() !== activeDeck.name)
        await decksApi.rename(activeDeck.id, draftName.trim());
      const before = new Map(activeDeck.cards.map((item) => [entryKey(item.cardId), item]));
      const after = new Map(draftCards.map((item) => [entryKey(item.cardId), item]));
      const allKeys = new Set([...before.keys(), ...after.keys()]);
      for (const key of allKeys) {
        const oldEntry = before.get(key);
        const newEntry = after.get(key);
        const cardId = newEntry?.cardId ?? oldEntry!.cardId;
        if (oldEntry && newEntry && oldEntry.quantity !== newEntry.quantity) {
          await decksApi.setCardQuantity(activeDeck.id, cardId, newEntry.quantity);
        } else if (!oldEntry && newEntry) {
          await decksApi.addCard(activeDeck.id, cardId, newEntry.quantity);
        } else if (oldEntry && !newEntry) {
          await decksApi.removeCard(activeDeck.id, cardId);
        }
      }
      const fresh = await decksApi.list();
      setDecks(fresh);
      const saved = fresh.find((deck) => deck.id === activeDeck.id);
      if (saved) {
        setDraftName(saved.name);
        setDraftCards(entriesFrom(saved));
      }
      setNotice('Alterações salvas.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível salvar as alterações.');
      // Atualiza a base persistida; o rascunho permanece para que o usuário possa tentar novamente.
      try {
        setDecks(await decksApi.list());
      } catch (refreshError) {
        console.error(
          'Não foi possível atualizar a lista de Decks após a falha ao salvar.',
          refreshError,
        );
      }
    } finally {
      setBusy(false);
    }
  }

  function requestDeckDeletion() {
    if (activeDeck && !busy) setDeleteConfirmationOpen(true);
  }

  async function deleteDeck() {
    if (!activeDeck || busy) return;
    setDeleteConfirmationOpen(false);
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await decksApi.delete(activeDeck.id, true);
      const remaining = decks.filter((deck) => deck.id !== activeDeck.id);
      setDecks(remaining);
      if (remaining.length) selectDeck(remaining[0]);
      else {
        setActiveId(null);
        setDraftName('');
        setDraftCards([]);
      }
      setNotice('Deck excluído.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível excluir o deck.');
    } finally {
      setBusy(false);
    }
  }

  if (loading)
    return (
      <main className="dashboard-loading" role="status" aria-live="polite">
        <img className="loading-logo" src="/images/webyugi-logo.png" alt="" />
        <p>Carregando seus decks…</p>
      </main>
    );
  if (!user)
    return (
      <main className="dashboard-loading">
        <p role="alert">{error || 'Não foi possível abrir sua área de decks.'}</p>
        <Link className="button button-primary" to="/login">
          Ir para o login
        </Link>
      </main>
    );

  return (
    <AppShell title="Meus decks" userName={user.name} isAdmin={user.isAdmin}>
      <div className="builder-content">
        <section className="builder-intro">
          <div>
            <span className="eyebrow">SUA OFICINA DE DECKS</span>
            <h1>Monte sua estratégia.</h1>
            <p className="muted">
              Escolha entre as cartas já cadastradas no catálogo e organize suas listas.
            </p>
          </div>
          <form className="new-deck-form" onSubmit={createDeck}>
            <label htmlFor="new-deck-name">Criar deck</label>
            <div>
              <input
                id="new-deck-name"
                value={newDeckName}
                onChange={(event) => setNewDeckName(event.target.value)}
                maxLength={150}
                placeholder="Nome do novo deck"
                required
              />
              <button className="button button-primary" disabled={busy}>
                Criar <span>＋</span>
              </button>
            </div>
          </form>
        </section>
        {error && (
          <p className="builder-message builder-error" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="builder-message builder-success" role="status">
            {notice}
          </p>
        )}
        {decks.length > 0 && (
          <nav className="deck-tabs" aria-label="Seus decks">
            {decks.map((deck) => (
              <button
                type="button"
                key={deck.id}
                className={`deck-tab ${deck.id === activeId ? 'selected' : ''}`}
                aria-pressed={deck.id === activeId}
                onClick={() => selectDeck(deck)}
              >
                {deck.name}
                <span>{deck.cardCount}/60 cartas</span>
              </button>
            ))}
          </nav>
        )}
        {activeDeck ? (
          <>
            <section className="builder-overview panel">
              <div className="builder-name">
                <label htmlFor="deck-name">Nome do deck</label>
                <input
                  id="deck-name"
                  value={draftName}
                  onChange={(event) => setDraftName(event.target.value)}
                  maxLength={150}
                  required
                />
              </div>
              <div className="progress-summary">
                <div className="progress-caption">
                  <strong>
                    {count}
                    <span>/60</span>
                  </strong>
                  <span
                    className={`validity-pill ${count >= 40 && count <= 60 ? 'valid' : 'incomplete'}`}
                  >
                    {count >= 40
                      ? 'Deck válido'
                      : count === 39
                        ? 'Falta 1 carta para o mínimo'
                        : `Faltam ${40 - count} cartas para o mínimo`}
                  </span>
                </div>
                <div
                  className="progress-track"
                  role="progressbar"
                  aria-label="Progresso do deck"
                  aria-valuemin={0}
                  aria-valuemax={60}
                  aria-valuenow={count}
                  aria-valuetext={`${count} de 60 cartas. ${count >= 40 ? 'Deck válido' : `Faltam ${40 - count} cartas para o mínimo.`}`}
                >
                  <span style={{ width: `${Math.min(100, (count / 60) * 100)}%` }} />
                </div>
                <div className="progress-labels">
                  <span>0 cartas</span>
                  <span>Mínimo: 40</span>
                  <span>Máximo: 60</span>
                </div>
              </div>
              <div className="builder-actions">
                <button
                  type="button"
                  className="button button-primary"
                  onClick={() => void saveChanges()}
                  disabled={busy || !dirty || !draftName.trim()}
                >
                  {busy ? 'Salvando…' : 'Salvar alterações'}
                </button>
                <button
                  type="button"
                  className="delete-deck-button"
                  onClick={requestDeckDeletion}
                  disabled={busy}
                >
                  Excluir deck
                </button>
              </div>
            </section>
            <div className="builder-columns">
              <section className="panel builder-catalog">
                <div className="builder-section-heading">
                  <div>
                    <span className="eyebrow">BIBLIOTECA</span>
                    <h2>Catálogo de cartas</h2>
                    <p className="muted">Adicione cartas existentes ao seu deck.</p>
                  </div>
                  <span className="count-pill">{cards.length}</span>
                </div>
                <div className="catalog-filters">
                  <label className="search-filter">
                    <span>Pesquisar carta</span>
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Nome da carta"
                    />
                  </label>
                  <label>
                    <span>Tipo</span>
                    <select value={type} onChange={(event) => setType(event.target.value)}>
                      <option value="">Todos</option>
                      {types.map((value) => (
                        <option key={value} value={value}>
                          {label(value)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span>Atributo</span>
                    <select
                      value={attribute}
                      onChange={(event) => setAttribute(event.target.value)}
                    >
                      <option value="">Todos</option>
                      {attributes.map((value) => (
                        <option key={value} value={value}>
                          {label(value)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span>Raça</span>
                    <select
                      value={monsterRace}
                      onChange={(event) => setMonsterRace(event.target.value)}
                    >
                      <option value="">Todas</option>
                      {races.map((value) => (
                        <option key={value} value={value}>
                          {label(value)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="builder-card-list">
                  {catalogLoading ? (
                    <div className="empty-state">Buscando cartas…</div>
                  ) : cards.length === 0 ? (
                    <div className="empty-state">Nenhuma carta encontrada com esses filtros.</div>
                  ) : (
                    cards.map((card) => {
                      const copies = draftCards
                        .filter((item) => item.cardId === card.id)
                        .reduce((sum, item) => sum + item.quantity, 0);
                      return (
                        <article className="builder-catalog-card" key={card.id}>
                          <div className="builder-card-image">
                            {card.imageUrl ? (
                              <img src={card.imageUrl} alt={card.name} loading="lazy" />
                            ) : (
                              <span aria-hidden="true">▧</span>
                            )}
                          </div>
                          <div className="builder-card-info">
                            <div className="builder-card-title">
                              <h3>{card.name}</h3>
                              <span className="type-tag">{label(card.type)}</span>
                            </div>
                            <p>
                              {[
                                card.archetype,
                                card.attribute && label(card.attribute),
                                card.monsterRace && label(card.monsterRace),
                                card.level != null && `Nível ${card.level}`,
                                card.attack != null && `ATK ${card.attack}`,
                                card.defense != null && `DEF ${card.defense}`,
                                card.rarity,
                              ]
                                .filter(Boolean)
                                .join(' · ') || card.description}
                            </p>
                            <span className="catalog-copy-count">{copies}/3 cópias no deck</span>
                          </div>
                          <button
                            className="add-card-button"
                            onClick={() => addCard(card)}
                            disabled={count >= 60 || copies >= 3 || busy}
                            aria-label={`Adicionar ${card.name}`}
                          >
                            ＋
                          </button>
                        </article>
                      );
                    })
                  )}
                </div>
              </section>
              <section className="panel selected-cards">
                <div className="builder-section-heading">
                  <div>
                    <span className="eyebrow">MAIN DECK</span>
                    <h2>Cartas selecionadas</h2>
                    <p className="muted">Ajuste a quantidade de cada carta.</p>
                  </div>
                  <span className="count-pill">{count}</span>
                </div>
                {draftCards.length === 0 ? (
                  <div className="selected-empty">
                    <span>✦</span>
                    <strong>Seu deck começa aqui</strong>
                    <p>Encontre uma carta no catálogo e adicione à lista.</p>
                  </div>
                ) : (
                  <div className="selected-card-list">
                    {draftCards.map((item) => (
                      <article className="selected-card-row" key={entryKey(item.cardId)}>
                        <div className="selected-card-image">
                          {item.imageUrl ? (
                            <img src={item.imageUrl} alt="" loading="lazy" />
                          ) : (
                            <span>▧</span>
                          )}
                        </div>
                        <div className="selected-card-info">
                          <strong>{item.name}</strong>
                          <small>Main Deck</small>
                        </div>
                        <div className="quantity-control">
                          <button
                            onClick={() => adjustCard(item, -1)}
                            disabled={busy}
                            aria-label={`Diminuir ${item.name}`}
                          >
                            −
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            onClick={() => adjustCard(item, 1)}
                            disabled={
                              busy ||
                              count >= 60 ||
                              draftCards
                                .filter((card) => card.cardId === item.cardId)
                                .reduce((sum, card) => sum + card.quantity, 0) >= 3
                            }
                            aria-label={`Aumentar ${item.name}`}
                          >
                            ＋
                          </button>
                        </div>
                        <button
                          className="remove-card-button"
                          onClick={() =>
                            setDraftCards((current) =>
                              current.filter(
                                (card) => entryKey(card.cardId) !== entryKey(item.cardId),
                              ),
                            )
                          }
                          disabled={busy}
                          aria-label={`Remover ${item.name}`}
                        >
                          ×
                        </button>
                      </article>
                    ))}
                  </div>
                )}
                <div className="selected-footer">
                  <span>Total no Main Deck</span>
                  <strong>{count} / 60</strong>
                </div>
              </section>
            </div>
          </>
        ) : (
          <section className="panel no-decks-state">
            <span className="panel-icon">✦</span>
            <h2>Crie seu primeiro deck</h2>
            <p>Escolha um nome acima para abrir sua área de montagem e começar pelo catálogo.</p>
          </section>
        )}
        <dialog
          ref={deleteDialogRef}
          className="delete-deck-dialog"
          role="alertdialog"
          aria-labelledby="delete-deck-title"
          aria-describedby="delete-deck-description"
          onCancel={(event) => {
            event.preventDefault();
            setDeleteConfirmationOpen(false);
          }}
          onClose={() => setDeleteConfirmationOpen(false)}
        >
          <div className="delete-deck-dialog-content">
            <span className="eyebrow">CONFIRMAÇÃO NECESSÁRIA</span>
            <h2 id="delete-deck-title">Excluir este Deck?</h2>
            <p id="delete-deck-description">
              O Deck “{activeDeck?.name}” será removido permanentemente. Esta ação não pode ser
              desfeita.
            </p>
            <div className="delete-deck-dialog-actions">
              <button
                ref={cancelDeleteButtonRef}
                type="button"
                className="button button-secondary"
                onClick={() => setDeleteConfirmationOpen(false)}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="button delete-deck-confirm"
                onClick={() => void deleteDeck()}
                disabled={busy}
              >
                Excluir Deck
              </button>
            </div>
          </div>
        </dialog>
      </div>
    </AppShell>
  );
}
