import '../health.css';

import { useEffect, useState } from 'react';

import { ApiError, apiRequest } from '../../../lib/api/client';

type HealthResponse = {
  status: string;
  message: string;
};

type HealthState =
  | { kind: 'checking'; message: string }
  | { kind: 'ok'; message: string }
  | { kind: 'error'; message: string };

export function HealthPage() {
  const [health, setHealth] = useState<HealthState>({
    kind: 'checking',
    message: 'Verificando API e banco de dados…',
  });

  useEffect(() => {
    let isActive = true;

    async function checkHealth() {
      try {
        const result = await apiRequest<HealthResponse>('/health', {
          method: 'GET',
          headers: { Accept: 'application/json' },
        });

        if (isActive && result.status === 'ok') {
          setHealth({ kind: 'ok', message: result.message });
        } else if (isActive) {
          setHealth({ kind: 'error', message: 'Não foi possível confirmar o estado do banco.' });
        }
      } catch (error) {
        if (!isActive) return;

        setHealth({
          kind: 'error',
          message:
            error instanceof ApiError
              ? error.message
              : 'Não foi possível consultar o estado da API e do banco.',
        });
      }
    }

    void checkHealth();
    return () => {
      isActive = false;
    };
  }, []);

  return (
    <main className="health-page">
      <section className="health-card" aria-labelledby="health-title">
        <p className="health-eyebrow">WebYugi · Verificação de serviço</p>
        <h1 id="health-title">Estado da aplicação</h1>
        <p
          className={`health-result health-result-${health.kind}`}
          role="status"
          aria-live="polite"
        >
          {health.message}
        </p>
        <p className="health-description">
          Esta página verifica se a API consegue executar uma consulta no banco de dados.
        </p>
        {health.kind === 'error' && (
          <button className="health-retry" type="button" onClick={() => window.location.reload()}>
            Tentar novamente
          </button>
        )}
      </section>
    </main>
  );
}
