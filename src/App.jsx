import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { ToastContainer } from './components/ui/Toast';
import { LoginPage } from './pages/LoginPage';
import { AdminDashboard } from './pages/AdminDashboard';
import { OrdersPage } from './pages/OrdersPage';
import { RidersPage } from './pages/RidersPage';
import { LiveMapPage } from './pages/LiveMapPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { SettingsPage } from './pages/SettingsPage';
import { RiderDashboard } from './pages/RiderDashboard';

function ConsoleRouter() {
  const { user, activePage } = useApp();

  if (!user) {
    return <LoginPage />;
  }

  if (user.role === 'rider') {
    return <RiderDashboard />;
  }

  const renderAdminPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <AdminDashboard />;
      case 'orders':
        return <OrdersPage />;
      case 'riders':
        return <RidersPage />;
      case 'live-map':
        return <LiveMapPage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <AdminDashboard />;
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-slate-950 text-[#0F172A] dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Header />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          {renderAdminPage()}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <ConsoleRouter />
      <ToastContainer />
    </AppProvider>
  );
}
