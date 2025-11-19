import { useState } from 'react';
import { Toaster } from 'react-hot-toast';
import { useAuth } from './hooks/useAuth';
import { Login } from './components/Login';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Navbar } from './components/Navbar';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { UserList } from './components/admin/UserList';
import { LocationList } from './components/admin/LocationList';
import { ShiftList } from './components/admin/ShiftList';
import { Reports } from './components/admin/Reports';
import { TimeOffApproval } from './components/admin/TimeOffApproval';
import { EmployeeDashboard } from './components/employee/EmployeeDashboard';
import { TimeOffRequests } from './components/employee/TimeOffRequests';
import { NotificationCenter } from './components/NotificationCenter';
import { NotificationSettings } from './components/NotificationSettings';

function App() {
  const { user, profile, loading, signIn } = useAuth();
  const [currentView, setCurrentView] = useState('dashboard');

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          <p className="mt-4 text-gray-600">Wird geladen...</p>
        </div>
      </div>
    );
  }

  if (!user || !profile) {
    return (
      <>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#fff',
              color: '#1f2937',
            },
            success: {
              iconTheme: {
                primary: '#22c55e',
                secondary: '#fff',
              },
            },
            error: {
              iconTheme: {
                primary: '#ef4444',
                secondary: '#fff',
              },
            },
          }}
        />
        <Login onLogin={signIn} />
      </>
    );
  }

  const renderContent = () => {
    // Gemeinsame Views für alle Rollen
    switch (currentView) {
      case 'notifications':
        return <NotificationCenter />;
      case 'notification-settings':
        return <NotificationSettings />;
    }

    // Rollen-spezifische Views
    if (profile.role === 'ADMIN') {
      switch (currentView) {
        case 'users':
          return <UserList />;
        case 'locations':
          return <LocationList />;
        case 'shifts':
          return <ShiftList />;
        case 'reports':
          return <Reports />;
        case 'time-off':
          return <TimeOffApproval />;
        default:
          return <AdminDashboard onNavigate={setCurrentView} />;
      }
    } else {
      switch (currentView) {
        case 'time-off':
          return <TimeOffRequests />;
        default:
          return <EmployeeDashboard onNavigate={setCurrentView} />;
      }
    }
  };

  return (
    <ProtectedRoute>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#fff',
            color: '#1f2937',
          },
          success: {
            iconTheme: {
              primary: '#ed0116',
              secondary: '#fff',
            },
          },
          error: {
            iconTheme: {
              primary: '#ef4444',
              secondary: '#fff',
            },
          },
        }}
      />
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-gray-100 to-gray-50 relative">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/5 rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-primary/5 rounded-full blur-3xl"></div>
        </div>
        <Navbar currentView={currentView} onNavigate={setCurrentView} />
        <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {renderContent()}
        </main>
      </div>
    </ProtectedRoute>
  );
}

export default App;
