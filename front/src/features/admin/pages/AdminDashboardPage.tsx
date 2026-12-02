import { Link } from 'react-router-dom';

import { Icon } from '../../../components/Icon';

export function AdminDashboardPage() {
  return (
    <section className="admin-dashboard-grid" aria-label="Áreas administrativas">
      <Link className="panel admin-action-card" to="/admin/users">
        <span className="admin-action-icon">
          <Icon name="users" size={24} />
        </span>
        <div>
          <span className="eyebrow">CONTAS</span>
          <h2>Gerenciar usuários</h2>
          <p>Consulte, pesquise e atualize nome e e-mail das contas cadastradas.</p>
        </div>
        <span className="admin-action-arrow">
          <Icon name="arrowRight" size={20} />
        </span>
      </Link>
      <Link className="panel admin-action-card" to="/admin/cards">
        <span className="admin-action-icon">
          <Icon name="card" size={24} />
        </span>
        <div>
          <span className="eyebrow">CATÁLOGO</span>
          <h2>Gerenciar cartas</h2>
          <p>Cadastre, pesquise, edite e remova cartas do catálogo.</p>
        </div>
        <span className="admin-action-arrow">
          <Icon name="arrowRight" size={20} />
        </span>
      </Link>
      <p className="admin-dashboard-note">
        As permissões são verificadas pela API em cada operação administrativa.
      </p>
    </section>
  );
}
