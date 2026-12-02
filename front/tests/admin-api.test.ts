import { beforeEach, describe, expect, it, vi } from 'vitest';

import { adminApi, cardsApi } from '../src/lib/api/endpoints';
import type { CardDto, UserDto } from '../src/types/api';

const user: UserDto = {
  id: 7,
  name: 'Duelista',
  email: 'duelista@example.com',
  dataCadastro: '2026-01-01',
  isAdmin: false,
  mustChangePassword: false,
};
const card: CardDto = { id: 13, name: 'Dragão', type: 'Monster', description: 'Efeito' };

function mockJsonResponse(value: unknown) {
  return {
    ok: true,
    status: 200,
    headers: { get: () => 'application/json' },
    json: async () => value,
  };
}

describe('admin API contracts', () => {
  beforeEach(() => vi.stubGlobal('fetch', vi.fn()));

  it('uses the backend admin route and includes the session cookie for user search', async () => {
    const fetchMock = vi.mocked(fetch).mockResolvedValue(mockJsonResponse([user]) as Response);
    await adminApi.listUsers('duelista@example.com');
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/api/admin/users?search=duelista%40example.com',
      expect.objectContaining({ credentials: 'include' }),
    );
  });

  it('updates only the backend permitted user fields', async () => {
    const fetchMock = vi.mocked(fetch).mockResolvedValue(mockJsonResponse(user) as Response);
    await adminApi.updateUser(user.id, { name: 'Novo nome', email: 'novo@example.com' });
    const [, options] = fetchMock.mock.calls[0];
    expect(JSON.parse(String(options?.body))).toEqual({
      name: 'Novo nome',
      email: 'novo@example.com',
    });
    expect(String(options?.body)).not.toContain('isAdmin');
  });

  it('sends card creation as multipart without setting a JSON content type', async () => {
    const fetchMock = vi.mocked(fetch).mockResolvedValue(mockJsonResponse(card) as Response);
    const form = new FormData();
    form.set('name', card.name);
    form.set('type', card.type);
    form.set('description', card.description);
    await cardsApi.create(form);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/cards');
    expect(options?.body).toBe(form);
    expect(new Headers(options?.headers).has('Content-Type')).toBe(false);
  });
});
