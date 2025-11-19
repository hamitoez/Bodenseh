import { useState, useEffect } from 'react';
import { Edit2, Trash2, Plus, Filter, Grid, List } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { notifyShiftCancelled } from '../../lib/notifications';
import type { ShiftWithDetails, Profile, Location } from '../../types/database';
import { ShiftForm } from './ShiftForm';
import { ShiftCalendar } from './ShiftCalendar';
import toast from 'react-hot-toast';

export function ShiftList() {
  const [shifts, setShifts] = useState<ShiftWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingShift, setEditingShift] = useState<ShiftWithDetails | null>(null);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [filters, setFilters] = useState({
    date: '',
    employeeId: '',
    locationId: '',
  });
  const [employees, setEmployees] = useState<Profile[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);

  useEffect(() => {
    loadEmployees();
    loadLocations();
  }, []);

  useEffect(() => {
    loadShifts();
  }, [filters]);

  const loadEmployees = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('last_name', { ascending: true });

      if (error) throw error;
      setEmployees(data || []);
    } catch (err) {
      console.error('Error loading employees:', err);
    }
  };

  const loadLocations = async () => {
    try {
      const { data, error } = await supabase
        .from('locations')
        .select('*')
        .order('name', { ascending: true });

      if (error) throw error;
      setLocations(data || []);
    } catch (err) {
      console.error('Error loading locations:', err);
    }
  };

  const loadShifts = async () => {
    try {
      let query = supabase
        .from('shifts')
        .select(`
          *,
          employee:profiles!shifts_employee_id_fkey(*),
          location:locations(*)
        `)
        .order('date', { ascending: false });

      if (filters.date) {
        query = query.eq('date', filters.date);
      }
      if (filters.employeeId) {
        query = query.eq('employee_id', filters.employeeId);
      }
      if (filters.locationId) {
        query = query.eq('location_id', filters.locationId);
      }

      const { data, error } = await query;

      if (error) throw error;
      setShifts(data || []);
    } catch (err) {
      setError('Fehler beim Laden der Schichten');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Möchten Sie diese Schicht wirklich löschen?')) {
      return;
    }

    try {
      // Schicht-Daten vor dem Löschen abrufen für Benachrichtigung
      const shift = shifts.find(s => s.id === id);

      const { error } = await supabase
        .from('shifts')
        .delete()
        .eq('id', id);

      if (error) throw error;

      // Benachrichtigung an Mitarbeiter senden
      if (shift) {
        await notifyShiftCancelled(shift.employee_id, {
          date: shift.date,
          startTime: shift.start_time,
          endTime: shift.end_time,
          locationName: shift.location.name,
          locationAddress: shift.location.address,
        });
      }

      toast.success('Schicht gelöscht und Mitarbeiter benachrichtigt');
      await loadShifts();
    } catch (err) {
      toast.error('Fehler beim Löschen der Schicht');
      console.error(err);
    }
  };

  const handleEdit = (shift: ShiftWithDetails) => {
    setEditingShift(shift);
    setShowForm(true);
  };

  const handleAdd = () => {
    setEditingShift(null);
    setShowForm(true);
  };

  const handleFormClose = () => {
    setShowForm(false);
    setEditingShift(null);
    loadShifts();
  };

  const clearFilters = () => {
    setFilters({
      date: '',
      employeeId: '',
      locationId: '',
    });
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-bold text-gray-800">Schichten</h2>
        <div className="flex items-center space-x-3">
          <div className="flex bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setViewMode('list')}
              className={`flex items-center space-x-2 px-3 py-2 rounded-md transition ${
                viewMode === 'list' ? 'bg-white shadow-sm text-primary' : 'text-gray-600'
              }`}
            >
              <List className="w-4 h-4" />
              <span className="text-sm font-medium">Liste</span>
            </button>
            <button
              onClick={() => setViewMode('calendar')}
              className={`flex items-center space-x-2 px-3 py-2 rounded-md transition ${
                viewMode === 'calendar' ? 'bg-white shadow-sm text-primary' : 'text-gray-600'
              }`}
            >
              <Grid className="w-4 h-4" />
              <span className="text-sm font-medium">Kalender</span>
            </button>
          </div>
          <button
            onClick={handleAdd}
            className="flex items-center space-x-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition shadow-lg"
          >
            <Plus className="w-5 h-5" />
            <span>Schicht hinzufügen</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md p-4">
        <div className="flex items-center space-x-2 mb-4">
          <Filter className="w-5 h-5 text-gray-600" />
          <h3 className="font-semibold text-gray-800">Filter</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Datum
            </label>
            <input
              type="date"
              value={filters.date}
              onChange={(e) => setFilters({ ...filters, date: e.target.value })}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Mitarbeiter
            </label>
            <select
              value={filters.employeeId}
              onChange={(e) => setFilters({ ...filters, employeeId: e.target.value })}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary focus:border-transparent"
            >
              <option value="">Alle Mitarbeiter</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.first_name} {emp.last_name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Standort
            </label>
            <select
              value={filters.locationId}
              onChange={(e) => setFilters({ ...filters, locationId: e.target.value })}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary focus:border-transparent"
            >
              <option value="">Alle Standorte</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        {(filters.date || filters.employeeId || filters.locationId) && (
          <button
            onClick={clearFilters}
            className="mt-4 text-sm text-primary hover:text-primary-dark font-medium"
          >
            Filter zurücksetzen
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {viewMode === 'calendar' ? (
        <ShiftCalendar
          shifts={shifts}
          onDateClick={(date) => {
            setFilters({ ...filters, date: date.toISOString().split('T')[0] });
            setViewMode('list');
          }}
        />
      ) : (
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Datum
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Zeit
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Mitarbeiter
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Standort
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Notizen
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Aktionen
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {shifts.map((shift) => (
                <tr key={shift.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {new Date(shift.date).toLocaleDateString('de-DE', {
                        weekday: 'short',
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                      })}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-600">
                      {shift.start_time} - {shift.end_time}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {shift.employee.first_name} {shift.employee.last_name}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{shift.location.name}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-600 max-w-xs truncate">
                      {shift.notes || '-'}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button
                      onClick={() => handleEdit(shift)}
                      className="text-primary hover:text-primary-dark mr-4"
                    >
                      <Edit2 className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleDelete(shift.id)}
                      className="text-red-600 hover:text-red-900"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {shifts.length === 0 && (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <p className="text-gray-600">Keine Schichten vorhanden</p>
          </div>
        )}
      </div>
      )}

      {showForm && (
        <ShiftForm
          shift={editingShift}
          employees={employees}
          locations={locations}
          onClose={handleFormClose}
        />
      )}
    </div>
  );
}
