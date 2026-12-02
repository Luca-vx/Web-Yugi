import type {
  CardDto,
  DeckDto,
  LoginRequest,
  SignupRequest,
  UpdateProfileRequest,
  UserDto,
} from '../../types/api';
import { apiRequest } from './client';

export const authApi = {
  signup: (data: SignupRequest) =>
    apiRequest<UserDto>('/users', { method: 'POST', body: JSON.stringify(data) }),
  login: (data: LoginRequest) =>
    apiRequest<UserDto>('/users/login', { method: 'POST', body: JSON.stringify(data) }),
  me: () => apiRequest<UserDto>('/users/me'),
  logout: () => apiRequest<void>('/users/logout', { method: 'POST' }),
  updateMe: (data: UpdateProfileRequest) =>
    apiRequest<UserDto>('/users/me', { method: 'PUT', body: JSON.stringify(data) }),
};

export const cardsApi = {
  list: (
    filters: {
      search?: string;
      type?: string;
      attribute?: string;
      monsterRace?: string;
      minAttack?: string;
      maxAttack?: string;
      minDefense?: string;
      maxDefense?: string;
      minLevel?: string;
      maxLevel?: string;
      archetype?: string;
      rarity?: string;
      description?: string;
    } = {},
  ) => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) if (value) query.set(key, value);
    return apiRequest<CardDto[]>(`/cards${query.size ? `?${query.toString()}` : ''}`);
  },
  get: (id: number) => apiRequest<CardDto>(`/cards/${id}`),
  create: (data: FormData) => apiRequest<CardDto>('/cards', { method: 'POST', body: data }),
  update: (id: number, data: FormData) =>
    apiRequest<CardDto>(`/cards/${id}`, { method: 'PUT', body: data }),
  delete: (id: number) => apiRequest<void>(`/cards/${id}`, { method: 'DELETE' }),
};

export const adminApi = {
  listUsers: (search = '') => {
    const query = new URLSearchParams();
    if (search.trim()) query.set('search', search.trim());
    return apiRequest<UserDto[]>(`/api/admin/users${query.size ? `?${query.toString()}` : ''}`);
  },
  getUser: (id: number) => apiRequest<UserDto>(`/api/admin/users/${id}`),
  updateUser: (id: number, data: { name: string; email: string }) =>
    apiRequest<UserDto>(`/api/admin/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ name: data.name, email: data.email }),
    }),
};

export const favoritesApi = {
  list: () => apiRequest<CardDto[]>('/favorites'),
  add: (cardId: number) => apiRequest<void>(`/favorites/${cardId}`, { method: 'POST' }),
  remove: (cardId: number) => apiRequest<void>(`/favorites/${cardId}`, { method: 'DELETE' }),
};

export const decksApi = {
  list: () => apiRequest<DeckDto[]>('/decks'),
  create: (name: string) =>
    apiRequest<DeckDto>('/decks', { method: 'POST', body: JSON.stringify({ name }) }),
  rename: (id: number, name: string) =>
    apiRequest<DeckDto>(`/decks/${id}`, { method: 'PUT', body: JSON.stringify({ name }) }),
  delete: (id: number, confirmed: boolean) =>
    apiRequest<void>(`/decks/${id}?confirmed=${confirmed}`, { method: 'DELETE' }),
  addCard: (deckId: number, cardId: number, quantity: number) =>
    apiRequest<DeckDto>(`/decks/${deckId}/cards/${cardId}`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    }),
  setCardQuantity: (deckId: number, cardId: number, quantity: number) =>
    apiRequest<DeckDto>(`/decks/${deckId}/cards/${cardId}`, {
      method: 'PUT',
      body: JSON.stringify({ quantity }),
    }),
  removeCard: (deckId: number, cardId: number) =>
    apiRequest<DeckDto>(`/decks/${deckId}/cards/${cardId}`, { method: 'DELETE' }),
};
