import { useState } from 'react';
import { LogOut, Users, MapPin, Calendar, LayoutDashboard, BarChart3, Palmtree, ChevronDown, User } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { NotificationBell } from './NotificationBell';

interface NavbarProps {
  currentView: string;
  onNavigate: (view: string) => void;
}

export function Navbar({ currentView, onNavigate }: NavbarProps) {
  const { profile, signOut } = useAuth();
  const [showUserMenu, setShowUserMenu] = useState(false);

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <nav className="sticky top-0 z-50 backdrop-blur-xl bg-white/95 border-b border-gray-200/80 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo Section */}
          <div className="flex items-center space-x-8">
            <div className="flex items-center">
              <img
                src="/_Transparent logo.png"
                alt="Bodenseh"
                className="h-12 w-auto object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            </div>

            {/* Desktop Navigation */}
            <div className="hidden lg:flex items-center space-x-2">
              {profile?.role === 'ADMIN' ? (
                <>
                  <NavButton
                    icon={<LayoutDashboard className="w-4 h-4" />}
                    label="Dashboard"
                    active={currentView === 'dashboard'}
                    onClick={() => onNavigate('dashboard')}
                  />
                  <NavButton
                    icon={<Users className="w-4 h-4" />}
                    label="Mitarbeiter"
                    active={currentView === 'users'}
                    onClick={() => onNavigate('users')}
                  />
                  <NavButton
                    icon={<MapPin className="w-4 h-4" />}
                    label="Standorte"
                    active={currentView === 'locations'}
                    onClick={() => onNavigate('locations')}
                  />
                  <NavButton
                    icon={<Calendar className="w-4 h-4" />}
                    label="Schichten"
                    active={currentView === 'shifts'}
                    onClick={() => onNavigate('shifts')}
                  />
                  <NavButton
                    icon={<BarChart3 className="w-4 h-4" />}
                    label="Berichte"
                    active={currentView === 'reports'}
                    onClick={() => onNavigate('reports')}
                  />
                  <NavButton
                    icon={<Palmtree className="w-4 h-4" />}
                    label="Abwesenheiten"
                    active={currentView === 'time-off'}
                    onClick={() => onNavigate('time-off')}
                  />
                </>
              ) : (
                <>
                  <NavButton
                    icon={<Calendar className="w-4 h-4" />}
                    label="Meine Schichten"
                    active={currentView === 'dashboard'}
                    onClick={() => onNavigate('dashboard')}
                  />
                  <NavButton
                    icon={<Palmtree className="w-4 h-4" />}
                    label="Abwesenheiten"
                    active={currentView === 'time-off'}
                    onClick={() => onNavigate('time-off')}
                  />
                </>
              )}
            </div>
          </div>

          {/* Right Section */}
          <div className="flex items-center space-x-3">
            {/* Notification Bell */}
            <div className="hidden sm:block">
              <NotificationBell />
            </div>

            {/* User Menu */}
            <div className="relative">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center space-x-3 px-3 py-2 rounded-xl hover:bg-gray-50 transition-colors"
              >
                <div className="hidden sm:block text-right">
                  <p className="text-sm font-semibold text-gray-900 leading-tight">
                    {profile?.first_name} {profile?.last_name}
                  </p>
                  <p className="text-xs text-secondary-600">
                    {profile?.role === 'ADMIN' ? 'Administrator' : 'Mitarbeiter'}
                  </p>
                </div>
                <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-white font-semibold shadow-md text-sm">
                  {profile?.first_name?.[0]}{profile?.last_name?.[0]}
                </div>
                <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${showUserMenu ? 'rotate-180' : ''}`} />
              </button>

              {/* Dropdown Menu */}
              {showUserMenu && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowUserMenu(false)}
                  />
                  <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-gray-200 py-2 z-20 animate-fade-in">
                    <div className="px-4 py-3 border-b border-gray-100">
                      <p className="text-sm font-semibold text-gray-900">
                        {profile?.first_name} {profile?.last_name}
                      </p>
                      <p className="text-xs text-secondary-600 mt-1">{profile?.email}</p>
                    </div>

                    <div className="py-2">
                      <button
                        onClick={() => {
                          onNavigate('notification-settings');
                          setShowUserMenu(false);
                        }}
                        className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center space-x-3 transition-colors"
                      >
                        <User className="w-4 h-4" />
                        <span>Einstellungen</span>
                      </button>
                    </div>

                    <div className="border-t border-gray-100 pt-2">
                      <button
                        onClick={() => {
                          handleSignOut();
                          setShowUserMenu(false);
                        }}
                        className="w-full px-4 py-2 text-left text-sm text-error hover:bg-error/5 flex items-center space-x-3 transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Abmelden</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Navigation */}
      <div className="lg:hidden border-t border-gray-200/80 bg-white">
        <div className="flex overflow-x-auto py-2 px-2 space-x-1 scrollbar-hide">
          {profile?.role === 'ADMIN' ? (
            <>
              <MobileNavButton
                icon={<LayoutDashboard className="w-5 h-5" />}
                label="Dashboard"
                active={currentView === 'dashboard'}
                onClick={() => onNavigate('dashboard')}
              />
              <MobileNavButton
                icon={<Users className="w-5 h-5" />}
                label="Team"
                active={currentView === 'users'}
                onClick={() => onNavigate('users')}
              />
              <MobileNavButton
                icon={<MapPin className="w-5 h-5" />}
                label="Orte"
                active={currentView === 'locations'}
                onClick={() => onNavigate('locations')}
              />
              <MobileNavButton
                icon={<Calendar className="w-5 h-5" />}
                label="Schichten"
                active={currentView === 'shifts'}
                onClick={() => onNavigate('shifts')}
              />
              <MobileNavButton
                icon={<BarChart3 className="w-5 h-5" />}
                label="Berichte"
                active={currentView === 'reports'}
                onClick={() => onNavigate('reports')}
              />
              <MobileNavButton
                icon={<Palmtree className="w-5 h-5" />}
                label="Urlaub"
                active={currentView === 'time-off'}
                onClick={() => onNavigate('time-off')}
              />
            </>
          ) : (
            <>
              <MobileNavButton
                icon={<Calendar className="w-5 h-5" />}
                label="Schichten"
                active={currentView === 'dashboard'}
                onClick={() => onNavigate('dashboard')}
              />
              <MobileNavButton
                icon={<Palmtree className="w-5 h-5" />}
                label="Urlaub"
                active={currentView === 'time-off'}
                onClick={() => onNavigate('time-off')}
              />
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

// Desktop Nav Button Component
interface NavButtonProps {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
}

function NavButton({ icon, label, active, onClick }: NavButtonProps) {
  return (
    <button
      onClick={onClick}
      className={`
        flex items-center space-x-2 px-4 py-2.5 rounded-lg
        transition-all duration-200 font-medium text-sm
        ${
          active
            ? 'bg-primary text-white shadow-lg'
            : 'text-secondary-600 hover:text-secondary-900 hover:bg-gray-50'
        }
      `}
    >
      <span>{icon}</span>
      <span>{label}</span>
    </button>
  );
}

// Mobile Nav Button Component
interface MobileNavButtonProps {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
}

function MobileNavButton({ icon, label, active, onClick }: MobileNavButtonProps) {
  return (
    <button
      onClick={onClick}
      className={`
        flex flex-col items-center justify-center space-y-1 px-4 py-2.5 rounded-lg
        transition-all duration-200 min-w-[72px]
        ${
          active
            ? 'bg-primary text-white'
            : 'text-secondary-600 hover:text-secondary-900 hover:bg-gray-50'
        }
      `}
    >
      <span>{icon}</span>
      <span className="text-xs font-medium whitespace-nowrap">{label}</span>
    </button>
  );
}
