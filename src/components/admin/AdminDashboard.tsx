import { useState, useEffect } from 'react';
import { Users, MapPin, Calendar, TrendingUp, BarChart3, ArrowRight } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/Card';
import { PageLoader } from '../ui/Loader';

interface AdminDashboardProps {
  onNavigate?: (view: string) => void;
}

export function AdminDashboard({ onNavigate }: AdminDashboardProps = {}) {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalLocations: 0,
    shiftsToday: 0,
    shiftsThisWeek: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const startOfWeek = new Date();
      startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay() + 1);
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(endOfWeek.getDate() + 6);

      const [usersRes, locationsRes, todayRes, weekRes] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('locations').select('id', { count: 'exact', head: true }),
        supabase
          .from('shifts')
          .select('id', { count: 'exact', head: true })
          .eq('date', today),
        supabase
          .from('shifts')
          .select('id', { count: 'exact', head: true })
          .gte('date', startOfWeek.toISOString().split('T')[0])
          .lte('date', endOfWeek.toISOString().split('T')[0]),
      ]);

      setStats({
        totalUsers: usersRes.count || 0,
        totalLocations: locationsRes.count || 0,
        shiftsToday: todayRes.count || 0,
        shiftsThisWeek: weekRes.count || 0,
      });
    } catch (err) {
      console.error('Error loading stats:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <PageLoader />;

  const statsCards = [
    {
      title: 'Mitarbeiter gesamt',
      value: stats.totalUsers,
      icon: Users,
      color: 'text-white',
      bgColor: 'bg-primary',
    },
    {
      title: 'Standorte',
      value: stats.totalLocations,
      icon: MapPin,
      color: 'text-white',
      bgColor: 'bg-secondary',
    },
    {
      title: 'Schichten heute',
      value: stats.shiftsToday,
      icon: Calendar,
      color: 'text-white',
      bgColor: 'bg-primary',
    },
    {
      title: 'Schichten diese Woche',
      value: stats.shiftsThisWeek,
      icon: TrendingUp,
      color: 'text-white',
      bgColor: 'bg-secondary',
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Dashboard</h1>
        <p className="text-gray-600">Übersicht über alle wichtigen Kennzahlen</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        {statsCards.map((stat, index) => (
          <Card key={index} hover padding="lg">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">{stat.title}</p>
                <p className="text-3xl font-bold text-gray-900">{stat.value}</p>
              </div>
              <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                <stat.icon className={`w-6 h-6 ${stat.color}`} strokeWidth={2.5} />
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Quick Info */}
      <Card padding="lg">
        <CardHeader>
          <CardTitle>Willkommen im Admin-Dashboard</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-600 mb-4">
            Hier haben Sie einen Überblick über alle wichtigen Kennzahlen der Schichtverwaltung.
          </p>
          <div className="space-y-3">
            <QuickInfoItem
              label="Verwaltung"
              description="Nutzen Sie die Navigation oben, um Mitarbeiter, Standorte und Schichten zu verwalten."
            />
            <QuickInfoItem
              label="Statistiken"
              description="Die Karten oben zeigen Ihnen die aktuellen Zahlen in Echtzeit."
            />
            <QuickInfoItem
              label="Benachrichtigungen"
              description="Über die Glocke oben rechts erhalten Sie wichtige Benachrichtigungen."
            />
          </div>

          {onNavigate && (
            <div className="mt-6 pt-6 border-t border-gray-200">
              <button
                onClick={() => onNavigate('reports')}
                className="w-full flex items-center justify-between px-4 py-3 bg-primary/5 hover:bg-primary/10 border border-primary/20 rounded-lg transition-all group"
              >
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-primary rounded-lg">
                    <BarChart3 className="w-5 h-5 text-white" />
                  </div>
                  <div className="text-left">
                    <p className="font-semibold text-gray-900">Berichte & Analytics</p>
                    <p className="text-sm text-gray-600">Detaillierte Auswertungen ansehen</p>
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 text-primary group-hover:translate-x-1 transition" />
              </button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

interface QuickInfoItemProps {
  label: string;
  description: string;
}

function QuickInfoItem({ label, description }: QuickInfoItemProps) {
  return (
    <div className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg">
      <div className="w-2 h-2 bg-primary rounded-full mt-2 flex-shrink-0"></div>
      <div>
        <p className="font-semibold text-gray-900">{label}</p>
        <p className="text-sm text-gray-600">{description}</p>
      </div>
    </div>
  );
}
