import { useState } from 'react';
import Layout from '@/components/Layout';
import Dashboard from '@/pages/Dashboard';
import GamingPage from '@/pages/GamingPage';
import Billing from '@/pages/Billing';
import Customers from '@/pages/Customers';
import Memberships from '@/pages/Memberships';
import Inventory from '@/pages/Inventory';
import Expenses from '@/pages/Expenses';
import Reports from '@/pages/Reports';
import Settings from '@/pages/Settings';
import { StoreProvider } from '@/store';
import type { PageKey } from '@/types';

function AppContent() {
  const [page, setPage] = useState<PageKey>('dashboard');

  const render = () => {
    switch (page) {
      case 'dashboard':
        return <Dashboard onNavigate={setPage} />;
      case 'pc':
        return <GamingPage type="pc" />;
      case 'ps5':
        return <GamingPage type="ps5" />;
      case 'billing':
        return <Billing />;
      case 'customers':
        return <Customers />;
      case 'memberships':
        return <Memberships />;
      case 'inventory':
        return <Inventory />;
      case 'expenses':
        return <Expenses />;
      case 'reports':
        return <Reports />;
      case 'settings':
        return <Settings />;
      default:
        return <Dashboard onNavigate={setPage} />;
    }
  };

  return (
    <Layout current={page} onNavigate={setPage}>
      {render()}
    </Layout>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppContent />
    </StoreProvider>
  );
}
