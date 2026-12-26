import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { TablesPage } from '@/features/tables/TablesPage';
import { ReservationsPage } from '@/features/reservations/ReservationsPage';
import { POSPage } from '@/features/pos/POSPage';
import { OrdersPage } from '@/features/orders/OrdersPage';
import { BillingPage } from '@/features/billing/BillingPage';
import { MenuPage } from '@/features/menu/MenuPage';
import { SettingsPage } from '@/features/settings/SettingsPage';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="tables" element={<TablesPage />} />
          <Route path="reservations" element={<ReservationsPage />} />
          <Route path="pos" element={<POSPage />} />
          <Route path="orders" element={<OrdersPage />} />
          <Route path="billing/:orderId" element={<BillingPage />} />
          <Route path="menu" element={<MenuPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
