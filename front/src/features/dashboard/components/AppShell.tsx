import { type ReactNode, useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';

import { Brand } from '../../../components/Brand';
import { Icon, type IconName } from '../../../components/Icon';
import { authApi } from '../../../lib/api/endpoints';

const destinations: { to: string; icon: IconName; label: string }[] = [
  { to: '/dashboard', icon: 'home', label: 'Início' },
  { to: '/catalogo', icon: 'catalog', label: 'Catálogo de cartas' },
  { to: '/decks', icon: 'decks', label: 'Meus decks' },
  { to: '/conta', icon: 'account', label: 'Minha conta' },
];

export function AppShell({
  children,
  title,
  userName,
  isAdmin = false,
  adminMode = false,
}: {
  children: ReactNode;
  title: string;
  userName?: string;
  isAdmin?: boolean;
  adminMode?: boolean;
}) {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('webyugi-sidebar-collapsed') === 'true';
    } catch (error) {
      console.warn(
        'Não foi possível ler a preferência de navegação do armazenamento local.',
        error,
      );
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const hadMobileMenuOpen = useRef(false);

  useEffect(() => {
    if (!mobileOpen) {
      if (hadMobileMenuOpen.current) menuButtonRef.current?.focus();
      hadMobileMenuOpen.current = false;
      return;
    }
    hadMobileMenuOpen.current = true;
    sidebarRef.current?.querySelector<HTMLAnchorElement>('.nav-link')?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [mobileOpen]);

  async function logout() {
    setLoggingOut(true);
    setLogoutError('');
    try {
      await authApi.logout();
      navigate('/', { replace: true });
    } catch (error) {
      setLogoutError(
        error instanceof Error ? error.message : 'Não foi possível encerrar a sessão.',
      );
    } finally {
      setLoggingOut(false);
    }
  }

  function toggleSidebar() {
    setCollapsed((value) => {
      try {
        localStorage.setItem('webyugi-sidebar-collapsed', String(!value));
      } catch (error) {
        console.warn(
          'A preferência de navegação não pôde ser salva; o menu continua funcional nesta sessão.',
          error,
        );
      }
      return !value;
    });
  }

  return (
    <div className={`dashboard-page app-layout ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <a className="skip-link" href="#app-content">
        Pular para o conteúdo
      </a>
      <aside
        id="platform-navigation"
        ref={sidebarRef}
        className={`sidebar ${mobileOpen ? 'open' : ''}`}
        aria-label="Navegação da plataforma"
      >
        <Brand />
        <button
          type="button"
          className="sidebar-collapse"
          onClick={toggleSidebar}
          aria-label={collapsed ? 'Expandir menu' : 'Minimizar menu'}
          aria-expanded={!collapsed}
          title={collapsed ? 'Expandir menu' : 'Minimizar menu'}
        >
          {collapsed ? '»' : '«'}
        </button>
        <div className="side-label">
          {adminMode ? 'ESPAÇO ADMINISTRATIVO' : 'ESPAÇO DO DUELISTA'}
        </div>
        <nav className="nav-list">
          {(adminMode
            ? [
                { to: '/admin', icon: 'settings' as IconName, label: 'Visão geral' },
                { to: '/admin/users', icon: 'account' as IconName, label: 'Usuários' },
                { to: '/admin/cards', icon: 'catalog' as IconName, label: 'Cartas' },
              ]
            : [
                ...destinations,
                ...(isAdmin
                  ? [{ to: '/admin', icon: 'settings' as IconName, label: 'Administração' }]
                  : []),
              ]
          ).map(({ to, icon, label }) => (
            <NavLink
              key={to}
              end={to === '/dashboard' || to === '/admin'}
              to={to}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              title={collapsed ? label : undefined}
              aria-label={collapsed ? label : undefined}
              onClick={() => setMobileOpen(false)}
            >
              <span className="nav-icon">
                <Icon name={icon} />
              </span>
              <span className="nav-label">{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="side-bottom">
          <span className="side-version">
            {adminMode ? 'WEBYUGI · ADMINISTRAÇÃO' : 'WEBYUGI · CENTRAL DO DUELISTA'}
          </span>
        </div>
      </aside>
      {mobileOpen && (
        <button
          className="sidebar-backdrop"
          aria-label="Fechar menu"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <main id="app-content" className="main-area" tabIndex={-1}>
        <header className="topbar">
          <button
            ref={menuButtonRef}
            type="button"
            className="menu-toggle"
            onClick={() => setMobileOpen((value) => !value)}
            aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={mobileOpen}
            aria-controls="platform-navigation"
          >
            ☰
          </button>
          <div className="breadcrumb">
            WebYugi <span aria-hidden="true">/</span> <strong>{title}</strong>
          </div>
          <div className="top-actions">
            <span className="status-dot" aria-hidden="true" />
            <span className="api-status">{userName ?? 'Conectado'}</span>
            <button
              type="button"
              className="top-link logout-link"
              onClick={() => void logout()}
              disabled={loggingOut}
            >
              {loggingOut ? 'Saindo…' : 'Sair'}
            </button>
          </div>
        </header>
        {logoutError && (
          <p className="logout-error" role="alert">
            {logoutError}
          </p>
        )}
        <div className="content-wrap">
          {children}
          <footer className="page-footer">
            <span>
              WEBYUGI <span className="footer-sep">/</span> Gestão de cartas e decks
            </span>
            <span>Feito para quem vive o duelo.</span>
          </footer>
        </div>
      </main>
    </div>
  );
}
