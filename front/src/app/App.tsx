import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { DashboardPage } from "../features/dashboard/pages/DashboardPage";
import { LandingPage } from "../features/landing/pages/LandingPage";
import { LoginPage } from "../features/auth/pages/LoginPage";
import { SignupPage } from "../features/auth/pages/SignupPage";
import { DeckBuilderPage } from "../features/decks/pages/DeckBuilderPage";
import { CatalogPage } from "../features/dashboard/pages/CatalogPage";
import { AccountPage } from "../features/dashboard/pages/AccountPage";
import { AdminRoute } from "../features/admin/components/AdminRoute";
import { AdminLayout } from "../features/admin/components/AdminLayout";
import { AdminDashboardPage } from "../features/admin/pages/AdminDashboardPage";
import { AdminUsersPage } from "../features/admin/pages/AdminUsersPage";
import { AdminCardsPage } from "../features/admin/pages/AdminCardsPage";
import { HealthPage } from "../features/health/pages/HealthPage";
import "../features/admin/admin.css";

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/health" element={<HealthPage />} />
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/cadastro" element={<SignupPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/decks" element={<DeckBuilderPage />} />
        <Route path="/catalogo" element={<CatalogPage />} />
        <Route path="/conta" element={<AccountPage />} />
        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="cards" element={<AdminCardsPage />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
