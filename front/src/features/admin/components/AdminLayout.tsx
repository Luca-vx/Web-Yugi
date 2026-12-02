import '../admin-icons.css';

import { NavLink, Outlet, useOutletContext } from 'react-router-dom';

import { Icon, type IconName } from '../../../components/Icon';
import type { UserDto } from '../../../types/api';
import { AppShell } from '../../dashboard/components/AppShell';

export function AdminLayout() {
  const user = useOutletContext<UserDto>();
  const destinations: { to: string; label: string; icon: IconName; end?: boolean }[] = [
    { to: '/admin', label: 'Visão geral', icon: 'dashboard', end: true },
    { to: '/admin/users', label: 'Usuários', icon: 'users' },
    { to: '/admin/cards', label: 'Cartas', icon: 'card' },
  ];
  return (
    <AppShell title="Administração" userName={user.name} isAdmin={user.isAdmin} adminMode>
      <section className="admin-heading">
        <div>
          <span className="eyebrow">ÁREA RESTRITA</span>
          <h1>Painel administrativo</h1>
          <p className="muted">Gerencie contas e o catálogo do WebYugi.</p>
        </div>
        <span className="admin-role-badge">Administrador</span>
      </section>
      <nav className="admin-subnav" aria-label="Seções administrativas">
        {destinations.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end}>
            <Icon name={item.icon} size={17} />
            {item.label}
          </NavLink>
        ))}
        <span className="admin-return-link" aria-current="page">
          Área exclusiva de administradores
        </span>
      </nav>
      <Outlet context={user} />
    </AppShell>
  );
}
