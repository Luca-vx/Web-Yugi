import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AppShell } from '../src/features/dashboard/components/AppShell';

describe('AppShell storage fallback', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders when browser storage is unavailable', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Storage is unavailable', 'SecurityError');
    });

    render(
      <MemoryRouter>
        <AppShell title="Início">
          <p>Conteúdo</p>
        </AppShell>
      </MemoryRouter>,
    );

    expect(screen.getByText('Conteúdo')).toBeInTheDocument();
    expect(
      screen.getByRole('complementary', { name: 'Navegação da plataforma' }),
    ).toBeInTheDocument();
  });
});
