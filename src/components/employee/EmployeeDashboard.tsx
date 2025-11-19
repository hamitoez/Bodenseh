import { useState, useEffect } from 'react';
import { Calendar, Clock, MapPin, FileText, ExternalLink, Palmtree, ArrowRight, Filter, X, ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react';
import { format, isSameDay, addDays, startOfWeek, endOfWeek, eachDayOfInterval, isToday, startOfMonth, endOfMonth, isSameMonth, addMonths, subMonths, isAfter, isBefore, parseISO } from 'date-fns';
import { de } from 'date-fns/locale';
import { supabase } from '../../lib/supabase';
import type { ShiftWithDetails } from '../../types/database';
import { useAuth } from '../../hooks/useAuth';
import { PageLoader } from '../ui/Loader';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { formatDateWithWeekday, formatDateShort, getRelativeDayName, formatTimeRange } from '../../utils/date';

interface EmployeeDashboardProps {
  onNavigate?: (view: string) => void;
}

export function EmployeeDashboard({ onNavigate }: EmployeeDashboardProps = {}) {
  const { profile } = useAuth();
  const [shifts, setShifts] = useState<ShiftWithDetails[]>([]);
  const [filteredShifts, setFilteredShifts] = useState<ShiftWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');

  useEffect(() => {
    if (profile) {
      loadShifts();
    }
  }, [profile]);

  useEffect(() => {
    applyFilters();
  }, [shifts, selectedDate]);

  const loadShifts = async () => {
    if (!profile) return;

    try {
      const today = new Date().toISOString().split('T')[0];

      const { data, error } = await supabase
        .from('shifts')
        .select(`
          *,
          employee:profiles!shifts_employee_id_fkey(*),
          location:locations(*)
        `)
        .eq('employee_id', profile.id)
        .gte('date', today)
        .order('date', { ascending: true })
        .limit(50);

      if (error) throw error;
      setShifts(data || []);
    } catch (err) {
      setError('Fehler beim Laden der Schichten');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...shifts];

    if (selectedDate) {
      const dateStr = format(selectedDate, 'yyyy-MM-dd');
      filtered = filtered.filter(shift => shift.date === dateStr);
    }

    setFilteredShifts(filtered);
  };

  const clearFilters = () => {
    setSelectedDate(null);
  };

  const getShiftsForDate = (date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    return shifts.filter(shift => shift.date === dateStr);
  };

  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

  if (loading) return <PageLoader />;

  const nextShift = shifts.length > 0 ? shifts[0] : null;
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const calendarDays = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Kompakte Welcome Card */}
      <div className="bg-primary rounded-xl p-6 shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white mb-1">
              Willkommen, {profile?.first_name}!
            </h1>
            <p className="text-white/90">
              {shifts.length} {shifts.length === 1 ? 'kommende Schicht' : 'kommende Schichten'}
            </p>
          </div>
          <div className="hidden sm:flex items-center space-x-2">
            <button
              onClick={() => setViewMode('list')}
              className={`px-4 py-2 rounded-lg transition ${
                viewMode === 'list'
                  ? 'bg-white text-primary shadow-md'
                  : 'bg-white/20 text-white hover:bg-white/30'
              }`}
            >
              <CalendarDays className="w-5 h-5" />
            </button>
            <button
              onClick={() => setViewMode('calendar')}
              className={`px-4 py-2 rounded-lg transition ${
                viewMode === 'calendar'
                  ? 'bg-white text-primary shadow-md'
                  : 'bg-white/20 text-white hover:bg-white/30'
              }`}
            >
              <Calendar className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-error/10 border border-error text-error px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {/* Mobile View Mode Toggle */}
      <div className="sm:hidden flex space-x-2">
        <button
          onClick={() => setViewMode('list')}
          className={`flex-1 px-4 py-2 rounded-lg font-semibold transition ${
            viewMode === 'list'
              ? 'bg-primary text-white shadow-md'
              : 'bg-white text-gray-700 border border-gray-200'
          }`}
        >
          Liste
        </button>
        <button
          onClick={() => setViewMode('calendar')}
          className={`flex-1 px-4 py-2 rounded-lg font-semibold transition ${
            viewMode === 'calendar'
              ? 'bg-primary text-white shadow-md'
              : 'bg-white text-gray-700 border border-gray-200'
          }`}
        >
          Kalender
        </button>
      </div>

      {viewMode === 'calendar' ? (
        /* Kalenderansicht */
        <Card padding="lg">
          {/* Kalender Header */}
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900">
              {format(currentMonth, 'MMMM yyyy', { locale: de })}
            </h2>
            <div className="flex space-x-2">
              <button
                onClick={prevMonth}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
              >
                <ChevronLeft className="w-5 h-5 text-gray-600" />
              </button>
              <button
                onClick={() => setCurrentMonth(new Date())}
                className="px-3 py-2 text-sm font-medium text-primary hover:bg-primary/5 rounded-lg transition"
              >
                Heute
              </button>
              <button
                onClick={nextMonth}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
              >
                <ChevronRight className="w-5 h-5 text-gray-600" />
              </button>
            </div>
          </div>

          {/* Kalender Grid */}
          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {/* Wochentage Header */}
            {['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((day) => (
              <div key={day} className="text-center py-2 text-xs sm:text-sm font-semibold text-gray-600">
                {day}
              </div>
            ))}

            {/* Kalendertage */}
            {calendarDays.map((day, idx) => {
              const dayShifts = getShiftsForDate(day);
              const hasShift = dayShifts.length > 0;
              const isDayToday = isToday(day);
              const isCurrentMonth = isSameMonth(day, currentMonth);

              return (
                <button
                  key={idx}
                  onClick={() => {
                    if (hasShift) {
                      setSelectedDate(day);
                      setViewMode('list');
                    }
                  }}
                  className={`
                    aspect-square p-1 sm:p-2 rounded-lg text-center transition relative
                    ${!isCurrentMonth ? 'opacity-30' : ''}
                    ${hasShift
                      ? 'bg-primary text-white hover:bg-primary-dark cursor-pointer shadow-md'
                      : isDayToday
                      ? 'bg-gray-200 border-2 border-primary'
                      : 'bg-gray-50 hover:bg-gray-100'
                    }
                  `}
                >
                  <div className="text-xs sm:text-sm font-semibold">
                    {format(day, 'd')}
                  </div>
                  {hasShift && (
                    <div className="text-[10px] sm:text-xs mt-0.5 opacity-90">
                      {dayShifts.length > 1 ? `${dayShifts.length}×` : format(parseISO(`2000-01-01T${dayShifts[0].start_time}`), 'HH:mm')}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Legende */}
          <div className="flex flex-wrap gap-4 mt-6 pt-6 border-t border-gray-200">
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 rounded bg-primary"></div>
              <span className="text-sm text-gray-600">Mit Schicht</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 rounded bg-gray-200 border-2 border-primary"></div>
              <span className="text-sm text-gray-600">Heute</span>
            </div>
          </div>
        </Card>
      ) : (
        /* Listenansicht */
        <>
          {nextShift && (
            /* Nächste Schicht Highlight */
            <Card padding="lg" className="border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <p className="text-xs uppercase tracking-wide text-primary font-semibold mb-1">
                    Nächste Schicht
                  </p>
                  <h2 className="text-xl font-bold text-gray-900">
                    {getRelativeDayName(nextShift.date)}
                  </h2>
                </div>
                <Badge variant={isToday(new Date(nextShift.date)) ? 'error' : 'info'}>
                  {isToday(new Date(nextShift.date)) ? 'Heute' : formatDateShort(nextShift.date)}
                </Badge>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <InfoItem
                  icon={<Clock className="w-5 h-5 text-primary" strokeWidth={2.5} />}
                  label="Uhrzeit"
                  value={formatTimeRange(nextShift.start_time, nextShift.end_time)}
                />
                <div>
                  <div className="flex items-start space-x-3">
                    <MapPin className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" strokeWidth={2.5} />
                    <div className="flex-1">
                      <p className="text-sm text-gray-600 font-medium">Standort</p>
                      <p className="text-base font-semibold text-gray-900">{nextShift.location.name}</p>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(nextShift.location.address)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center space-x-1 text-primary hover:text-primary-dark text-sm font-medium mt-2"
                      >
                        <ExternalLink className="w-4 h-4" strokeWidth={2.5} />
                        <span>Route</span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              {nextShift.notes && (
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <InfoItem
                    icon={<FileText className="w-5 h-5 text-primary" strokeWidth={2.5} />}
                    label="Notizen"
                    value={nextShift.notes}
                  />
                </div>
              )}
            </Card>
          )}

          {/* Filter */}
          <Card padding="lg">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <Filter className="w-5 h-5 text-gray-600" />
                <h3 className="font-semibold text-gray-800">Filter</h3>
              </div>
              {selectedDate && (
                <button
                  onClick={clearFilters}
                  className="text-sm text-primary hover:text-primary-dark font-medium flex items-center space-x-1"
                >
                  <X className="w-4 h-4" />
                  <span>Zurücksetzen</span>
                </button>
              )}
            </div>

            <div className="flex items-center space-x-2">
              <input
                type="date"
                value={selectedDate ? format(selectedDate, 'yyyy-MM-dd') : ''}
                onChange={(e) => setSelectedDate(e.target.value ? new Date(e.target.value) : null)}
                className="flex-1 px-4 py-2 rounded-lg border-2 border-gray-200 focus:ring-2 focus:ring-primary focus:border-primary transition"
              />
              {selectedDate && (
                <Badge variant="info">
                  {filteredShifts.length} Schicht{filteredShifts.length !== 1 ? 'en' : ''}
                </Badge>
              )}
            </div>
          </Card>

          {/* Alle kommenden Schichten */}
          {filteredShifts.length > 0 ? (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-semibold text-gray-900">
                  {selectedDate ? `Schichten am ${formatDateWithWeekday(format(selectedDate, 'yyyy-MM-dd'))}` : 'Alle kommenden Schichten'}
                </h3>
                <Badge variant="secondary">
                  {filteredShifts.length} {filteredShifts.length === 1 ? 'Schicht' : 'Schichten'}
                </Badge>
              </div>
              <div className="grid gap-4">
                {filteredShifts.map((shift) => (
                  <ShiftCard key={shift.id} shift={shift} />
                ))}
              </div>
            </div>
          ) : (
            <Card padding="lg">
              <div className="text-center py-12">
                <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" strokeWidth={2} />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {selectedDate ? 'Keine Schichten an diesem Tag' : 'Keine Schichten vorhanden'}
                </h3>
                <p className="text-gray-600">
                  {selectedDate ? 'Versuchen Sie einen anderen Tag auszuwählen.' : 'Es wurden noch keine Schichten zugewiesen.'}
                </p>
              </div>
            </Card>
          )}

          {/* Quick Actions */}
          {onNavigate && (
            <Card padding="lg">
              <h3 className="text-lg font-semibold text-gray-900 mb-3">Schnellzugriff</h3>
              <button
                onClick={() => onNavigate('time-off')}
                className="w-full flex items-center justify-between px-4 py-3 bg-primary/5 hover:bg-primary/10 border border-primary/20 rounded-lg transition-all group"
              >
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-primary rounded-lg">
                    <Palmtree className="w-5 h-5 text-white" />
                  </div>
                  <div className="text-left">
                    <p className="font-semibold text-gray-900">Urlaub & Abwesenheiten</p>
                    <p className="text-sm text-gray-600">Urlaubsanträge und Krankmeldungen verwalten</p>
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 text-primary group-hover:translate-x-1 transition" />
              </button>
            </Card>
          )}
        </>
      )}
    </div>
  );
}

// Info Item Component
interface InfoItemProps {
  icon: React.ReactNode;
  label: string;
  value: string;
}

function InfoItem({ icon, label, value }: InfoItemProps) {
  return (
    <div className="flex items-start space-x-3">
      <div className="mt-0.5 flex-shrink-0">{icon}</div>
      <div className="flex-1">
        <p className="text-sm text-gray-600 font-medium">{label}</p>
        <p className="text-base font-semibold text-gray-900">{value}</p>
      </div>
    </div>
  );
}

// Compact Shift Card
interface ShiftCardProps {
  shift: ShiftWithDetails;
}

function ShiftCard({ shift }: ShiftCardProps) {
  const isDayToday = isToday(new Date(shift.date));
  const isTomorrow = isSameDay(new Date(shift.date), addDays(new Date(), 1));

  return (
    <Card hover padding="md" className="border-l-4 border-l-primary">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        {/* Linke Seite - Datum und Zeit */}
        <div className="flex-1">
          <div className="flex items-center space-x-2 mb-2">
            <p className="font-semibold text-gray-900">{formatDateWithWeekday(shift.date)}</p>
            {(isDayToday || isTomorrow) && (
              <Badge variant={isDayToday ? 'error' : 'warning'} size="sm">
                {isDayToday ? 'Heute' : 'Morgen'}
              </Badge>
            )}
          </div>

          <div className="flex flex-wrap gap-4 text-sm">
            <div className="flex items-center space-x-2">
              <Clock className="w-4 h-4 text-gray-500" strokeWidth={2.5} />
              <span className="text-gray-900 font-medium">
                {formatTimeRange(shift.start_time, shift.end_time)}
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <MapPin className="w-4 h-4 text-gray-500" strokeWidth={2.5} />
              <span className="text-gray-900 font-medium">{shift.location.name}</span>
            </div>
          </div>

          {shift.notes && (
            <div className="mt-2 text-sm text-gray-600 flex items-start space-x-2">
              <FileText className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
              <span>{shift.notes}</span>
            </div>
          )}
        </div>

        {/* Rechte Seite - Route Button */}
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(shift.location.address)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center space-x-2 px-4 py-2 bg-primary text-white rounded-lg hover:shadow-lg transition font-medium whitespace-nowrap"
        >
          <MapPin className="w-4 h-4" strokeWidth={2.5} />
          <span>Route</span>
        </a>
      </div>
    </Card>
  );
}
