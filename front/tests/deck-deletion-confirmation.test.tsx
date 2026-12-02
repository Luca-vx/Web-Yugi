import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { DeckBuilderPage } from '../src/features/decks/pages/DeckBuilderPage';
import { authApi, cardsApi, decksApi } from '../src/lib/api/endpoints';
import type { DeckDto, UserDto } from '../src/types/api';

vi.mock('../src/lib/api/endpoints', () => ({
  authApi: { me: vi.fn(), logout: vi.fn() },
  cardsApi: { list: vi.fn() },
  decksApi: { list: vi.fn(), delete: vi.fn() },
}));

const user: UserDto = {
  id: 12,
  name: 'Duelista',
  email: 'duelista@example.com',
  dataCadastro: '2026-01-01',
  isAdmin: false,
  mustChangePassword: false,
};
const deck: DeckDto = {
  id: 42,
  name: 'Deck de teste',
  createdAt: '2026-01-01',
  cardCount: 0,
  minimumCardCount: 40,
  maximumCardCount: 60,
  isValid: false,
  cards: [],
};
const showModalDescriptor = Object.getOwnPropertyDescriptor(
  HTMLDialogElement.prototype,
  'showModal',
);
const closeDescriptor = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close');

describe('deck deletion confirmation', () => {
  beforeAll(() => {
    if (!HTMLDialogElement.prototype.showModal) {
      Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
        configurable: true,
        value(this: HTMLDialogElement) {
          this.open = true;
        },
      });
    }
    if (!HTMLDialogElement.prototype.close) {
      Object.defineProperty(HTMLDialogElement.prototype, 'close', {
        configurable: true,
        value(this: HTMLDialogElement) {
          this.open = false;
          this.dispatchEvent(new Event('close'));
        },
      });
    }
  });
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(authApi.me).mockResolvedValue(user);
    vi.mocked(authApi.logout).mockResolvedValue(undefined);
    vi.mocked(cardsApi.list).mockResolvedValue([]);
    vi.mocked(decksApi.list).mockResolvedValue([deck]);
    vi.mocked(decksApi.delete).mockResolvedValue(undefined);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });
  afterAll(() => {
    if (showModalDescriptor)
      Object.defineProperty(HTMLDialogElement.prototype, 'showModal', showModalDescriptor);
    else delete (HTMLDialogElement.prototype as Partial<HTMLDialogElement>).showModal;
    if (closeDescriptor)
      Object.defineProperty(HTMLDialogElement.prototype, 'close', closeDescriptor);
    else delete (HTMLDialogElement.prototype as Partial<HTMLDialogElement>).close;
  });

  it('keeps the deck when the user cancels the in-page confirmation', async () => {
    const browserConfirmation = vi.spyOn(window, 'confirm');
    render(
      <MemoryRouter>
        <DeckBuilderPage />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Excluir deck' }));
    expect(
      await screen.findByRole('alertdialog', { name: 'Excluir este Deck?' }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(browserConfirmation).not.toHaveBeenCalled();
    expect(decksApi.delete).not.toHaveBeenCalled();
  });

  it('sends the explicit confirmation after the user accepts in the page', async () => {
    const browserConfirmation = vi.spyOn(window, 'confirm');
    render(
      <MemoryRouter>
        <DeckBuilderPage />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Excluir deck' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Excluir Deck' }));

    await waitFor(() => expect(decksApi.delete).toHaveBeenCalledWith(deck.id, true));
    expect(browserConfirmation).not.toHaveBeenCalled();
    expect(await screen.findByRole('status')).toHaveTextContent('Deck excluído.');
  });
});
