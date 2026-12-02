import { type FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

import { Icon } from '../../../components/Icon';
import { ApiError } from '../../../lib/api/client';
import { cardsApi } from '../../../lib/api/endpoints';
import type { CardDto } from '../../../types/api';
import { getImagePath } from '../../dashboard/components/CatalogCard';

const cardTypes = ['Monster', 'Spell', 'Trap'];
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
type CardValues = {
  name: string;
  type: string;
  attribute: string;
  monsterRace: string;
  level: string;
  attack: string;
  defense: string;
  archetype: string;
  rarity: string;
  description: string;
};
const emptyValues: CardValues = {
  name: '',
  type: 'Monster',
  attribute: '',
  monsterRace: '',
  level: '',
  attack: '',
  defense: '',
  archetype: '',
  rarity: '',
  description: '',
};

function valuesFromCard(card: CardDto): CardValues {
  return {
    name: card.name,
    type: card.type,
    attribute: card.attribute ?? '',
    monsterRace: card.monsterRace ?? '',
    level: card.level?.toString() ?? '',
    attack: card.attack?.toString() ?? '',
    defense: card.defense?.toString() ?? '',
    archetype: card.archetype ?? '',
    rarity: card.rarity ?? '',
    description: card.description,
  };
}

function createCardForm(values: CardValues, image: File | null) {
  const form = new FormData();
  form.set('name', values.name.trim());
  form.set('type', values.type);
  form.set('description', values.description.trim());
  for (const [key, value] of Object.entries(values)) {
    if (['name', 'type', 'description'].includes(key)) continue;
    if (value.trim()) form.set(key, value.trim());
  }
  if (image) form.set('image', image);
  return form;
}

export function AdminCardsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [cards, setCards] = useState<CardDto[]>([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [attributeFilter, setAttributeFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [blocked, setBlocked] = useState(false);
  const [reload, setReload] = useState(0);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<CardDto | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setBlocked(false);
    cardsApi
      .list({ search, type: typeFilter, attribute: attributeFilter })
      .then((result) => {
        if (active) setCards(result);
      })
      .catch((reason) => {
        if (!active) return;
        if (reason instanceof ApiError && reason.status === 401)
          navigate('/login', { replace: true });
        else if (reason instanceof ApiError && reason.status === 403) {
          setCards([]);
          setEditing(null);
          setEditorOpen(false);
          setBlocked(true);
        } else
          setError(
            reason instanceof Error ? reason.message : 'Não foi possível carregar o catálogo.',
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, typeFilter, attributeFilter, reload, navigate]);

  const filteredCards = cards;
  const pageSize = 24;
  const pageCount = Math.max(1, Math.ceil(filteredCards.length / pageSize));
  const visibleCards = filteredCards.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    setPage(1);
  }, [search, typeFilter, attributeFilter]);
  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);
  useEffect(() => {
    if (searchParams.get('new') !== '1') return;
    setEditing(null);
    setEditorOpen(true);
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete('new');
        return next;
      },
      { replace: true },
    );
  }, [searchParams, setSearchParams]);

  async function editCard(id: number) {
    setError('');
    setFeedback('');
    try {
      setEditing(await cardsApi.get(id));
      setEditorOpen(true);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401)
        navigate('/login', { replace: true });
      else if (reason instanceof ApiError && reason.status === 403) {
        setCards([]);
        setBlocked(true);
      } else
        setError(reason instanceof Error ? reason.message : 'Não foi possível consultar a carta.');
    }
  }

  async function removeCard(card: CardDto) {
    if (!window.confirm(`Remover “${card.name}” do catálogo?`)) return;
    setError('');
    setFeedback('');
    try {
      await cardsApi.delete(card.id);
      setCards((current) => current.filter((item) => item.id !== card.id));
      if (editing?.id === card.id) {
        setEditing(null);
        setEditorOpen(false);
      }
      setFeedback('Carta removida do catálogo.');
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401)
        navigate('/login', { replace: true });
      else if (reason instanceof ApiError && reason.status === 403) {
        setCards([]);
        setEditing(null);
        setEditorOpen(false);
        setBlocked(true);
      } else
        setError(
          reason instanceof Error
            ? reason.message
            : 'Não foi possível remover a carta. Cartas usadas em decks não podem ser removidas.',
        );
    }
  }

  async function saveCard(values: CardValues, image: File | null, event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setFeedback('');
    try {
      const form = createCardForm(values, image);
      if (editing) await cardsApi.update(editing.id, form);
      else await cardsApi.create(form);
      setFeedback(editing ? 'Carta atualizada.' : 'Carta cadastrada.');
      setEditorOpen(false);
      setEditing(null);
      setReload((value) => value + 1);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401)
        navigate('/login', { replace: true });
      else if (reason instanceof ApiError && reason.status === 403) {
        setCards([]);
        setEditing(null);
        setEditorOpen(false);
        setBlocked(true);
      } else
        setError(reason instanceof Error ? reason.message : 'Não foi possível salvar a carta.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="admin-page-content">
      <div className="admin-page-title">
        <div>
          <span className="eyebrow">CATÁLOGO</span>
          <h2>Cartas</h2>
          <p className="muted">Pesquise, cadastre e mantenha os dados e imagens das cartas.</p>
        </div>
        <button
          type="button"
          className="button button-primary admin-icon-button"
          onClick={() => {
            setEditing(null);
            setEditorOpen(true);
            setError('');
            setFeedback('');
          }}
        >
          <Icon name="plus" size={17} />
          Nova carta
        </button>
      </div>
      {feedback && (
        <p className="admin-success" role="status">
          {feedback}
        </p>
      )}
      {blocked ? (
        <div className="admin-alert" role="alert">
          <strong>Acesso administrativo revogado.</strong>
          <span>As operações administrativas foram interrompidas.</span>
          <Link className="button button-secondary" to="/dashboard">
            Voltar à aplicação
          </Link>
        </div>
      ) : (
        <>
          <div className="panel admin-toolbar admin-card-filters">
            <label className="admin-search">
              <span>Pesquisar pelo nome</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Nome da carta"
              />
            </label>
            <label>
              <span>Tipo</span>
              <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
                <option value="">Todos os tipos</option>
                {cardTypes.map((type) => (
                  <option key={type}>{type}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Atributo</span>
              <select
                value={attributeFilter}
                onChange={(event) => setAttributeFilter(event.target.value)}
              >
                <option value="">Todos</option>
                {attributes.map((attribute) => (
                  <option key={attribute}>{attribute}</option>
                ))}
              </select>
            </label>
            <span className="admin-toolbar-hint">
              {loading ? 'Carregando…' : `${filteredCards.length} cartas`}
            </span>
          </div>
          {error && (
            <p className="admin-error" role="alert">
              {error}
            </p>
          )}
          <div className="admin-card-grid" aria-busy={loading}>
            {loading ? (
              <p className="admin-empty" role="status">
                Carregando cartas…
              </p>
            ) : filteredCards.length ? (
              visibleCards.map((card) => (
                <article className="panel admin-card-item" key={card.id}>
                  <div className="admin-card-image">
                    {getImagePath(card.imageUrl) ? (
                      <img
                        src={getImagePath(card.imageUrl)!}
                        alt={`Imagem de ${card.name}`}
                        loading="lazy"
                      />
                    ) : (
                      <Icon name="image" size={24} />
                    )}
                  </div>
                  <div className="admin-card-info">
                    <span className="admin-card-type">
                      {card.type}
                      {card.attribute ? ` · ${card.attribute}` : ''}
                    </span>
                    <h3>{card.name}</h3>
                    <p>
                      {card.level != null ? `Nível ${card.level}` : ''}
                      {card.attack != null ? ` · ATK ${card.attack}` : ''}
                      {card.defense != null ? ` · DEF ${card.defense}` : ''}
                    </p>
                    <p className="admin-card-description">{card.description}</p>
                    {card.archetype && <small>Arquétipo: {card.archetype}</small>}
                  </div>
                  <div className="admin-card-actions">
                    <button
                      type="button"
                      className="button button-secondary admin-icon-button"
                      onClick={() => void editCard(card.id)}
                    >
                      <Icon name="edit" size={15} />
                      Editar
                    </button>
                    <button
                      type="button"
                      className="button button-danger admin-icon-button"
                      onClick={() => void removeCard(card)}
                    >
                      <Icon name="trash" size={15} />
                      Remover
                    </button>
                  </div>
                </article>
              ))
            ) : (
              <p className="panel admin-empty">
                {search || typeFilter || attributeFilter
                  ? 'Nenhuma carta corresponde aos filtros.'
                  : 'O catálogo ainda não tem cartas.'}
              </p>
            )}
          </div>
          {!loading && filteredCards.length > pageSize && (
            <nav className="admin-pagination" aria-label="Paginação do catálogo">
              <button
                type="button"
                className="button button-secondary"
                disabled={page <= 1}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
              >
                Anterior
              </button>
              <span>
                Página {page} de {pageCount} · {filteredCards.length} cartas
              </span>
              <button
                type="button"
                className="button button-secondary"
                disabled={page >= pageCount}
                onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
              >
                Próxima
              </button>
            </nav>
          )}
          {editorOpen && (
            <CardEditor
              key={editing?.id ?? 'new'}
              card={editing}
              busy={busy}
              error={error}
              onCancel={() => {
                setEditorOpen(false);
                setEditing(null);
                setError('');
              }}
              onSave={saveCard}
            />
          )}
        </>
      )}
    </section>
  );
}

function CardEditor({
  card,
  busy,
  error,
  onCancel,
  onSave,
}: {
  card: CardDto | null;
  busy: boolean;
  error: string;
  onCancel: () => void;
  onSave: (values: CardValues, image: File | null, event: FormEvent) => void;
}) {
  const [values, setValues] = useState<CardValues>(() =>
    card ? valuesFromCard(card) : emptyValues,
  );
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(() => getImagePath(card?.imageUrl));
  const [imageError, setImageError] = useState('');
  useEffect(() => {
    if (!image) return;
    const url = URL.createObjectURL(image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);
  function update<K extends keyof CardValues>(key: K, value: CardValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }
  function selectImage(file?: File) {
    setImageError('');
    if (!file) {
      setImage(null);
      setPreview(getImagePath(card?.imageUrl));
      return;
    }
    if (
      file.size > 5 * 1024 * 1024 ||
      !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)
    ) {
      setImageError('Escolha uma imagem JPG, PNG, WEBP ou GIF de até 5 MB.');
      return;
    }
    setImage(file);
  }
  return (
    <form
      className="panel admin-edit-panel admin-card-editor"
      onSubmit={(event) => onSave(values, image, event)}
    >
      <div className="admin-edit-heading">
        <div>
          <span className="eyebrow">{card ? `CARTA #${card.id}` : 'NOVA CARTA'}</span>
          <h3>{card ? 'Editar carta' : 'Cadastrar carta'}</h3>
        </div>
        <button type="button" className="button button-secondary" onClick={onCancel}>
          Fechar
        </button>
      </div>
      <div className="admin-form-grid">
        <label>
          Nome
          <input
            value={values.name}
            onChange={(event) => update('name', event.target.value)}
            required
            maxLength={200}
          />
        </label>
        <label>
          Tipo
          <select
            value={values.type}
            onChange={(event) => update('type', event.target.value)}
            required
          >
            {cardTypes.map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>
        </label>
        <label>
          Atributo
          <select
            value={values.attribute}
            onChange={(event) => update('attribute', event.target.value)}
          >
            <option value="">Não se aplica</option>
            {attributes.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <label>
          Raça
          <select
            value={values.monsterRace}
            onChange={(event) => update('monsterRace', event.target.value)}
          >
            <option value="">Não se aplica</option>
            {races.map((value) => (
              <option key={value} value={value}>
                {value.replace(/([a-z])([A-Z])/g, '$1 $2')}
              </option>
            ))}
          </select>
        </label>
        <label>
          Nível
          <input
            type="number"
            min="0"
            max="13"
            value={values.level}
            onChange={(event) => update('level', event.target.value)}
          />
        </label>
        <label>
          ATK
          <input
            type="number"
            step="1"
            value={values.attack}
            onChange={(event) => update('attack', event.target.value)}
          />
        </label>
        <label>
          DEF
          <input
            type="number"
            step="1"
            value={values.defense}
            onChange={(event) => update('defense', event.target.value)}
          />
        </label>
        <label>
          Arquétipo
          <input
            value={values.archetype}
            onChange={(event) => update('archetype', event.target.value)}
            maxLength={100}
          />
        </label>
        <label>
          Raridade
          <input
            value={values.rarity}
            onChange={(event) => update('rarity', event.target.value)}
            maxLength={50}
          />
        </label>
        <label className="admin-description-field">
          Descrição / efeito
          <textarea
            value={values.description}
            onChange={(event) => update('description', event.target.value)}
            required
            rows={4}
          />
        </label>
      </div>
      <div className="admin-image-field">
        <label>
          Imagem da carta
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={(event) => selectImage(event.target.files?.[0])}
          />
        </label>
        {preview && (
          <img className="admin-image-preview" src={preview} alt="Prévia da imagem da carta" />
        )}
        {imageError && (
          <span className="admin-error" role="alert">
            {imageError}
          </span>
        )}
        <small>
          JPG, PNG, WEBP ou GIF · até 5 MB. Sem novo arquivo, a imagem atual será mantida.
        </small>
      </div>
      {error && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}
      <div className="admin-form-actions">
        <button
          type="button"
          className="button button-secondary"
          onClick={onCancel}
          disabled={busy}
        >
          Cancelar
        </button>
        <button
          type="submit"
          className="button button-primary"
          disabled={busy || Boolean(imageError)}
        >
          {busy ? 'Salvando…' : card ? 'Salvar carta' : 'Cadastrar carta'}
        </button>
      </div>
    </form>
  );
}
