import { useState, useEffect } from 'react';
import { X, Users, Calendar, Clock, MapPin, FileText, Sunrise, Sunset, Moon, Sun } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '../../lib/supabase';
import { notifyShiftAssigned, notifyShiftChanged } from '../../lib/notifications';
import type { ShiftWithDetails, Profile, Location } from '../../types/database';
import { addDays, eachDayOfInterval, format } from 'date-fns';

interface ShiftFormProps {
  shift: ShiftWithDetails | null;
  employees: Profile[];
  locations: Location[];
  onClose: () => void;
}

type ShiftType = 'EARLY' | 'LATE' | 'NIGHT' | 'DAY' | 'CUSTOM';

const SHIFT_PRESETS = {
  EARLY: { label: 'Frühschicht', icon: Sunrise, start: '06:00', end: '14:00', color: 'bg-orange-500' },
  LATE: { label: 'Spätschicht', icon: Sunset, start: '14:00', end: '22:00', color: 'bg-purple-500' },
  NIGHT: { label: 'Nachtschicht', icon: Moon, start: '22:00', end: '06:00', color: 'bg-indigo-900' },
  DAY: { label: 'Tagesschicht', icon: Sun, start: '08:00', end: '17:00', color: 'bg-yellow-500' },
  CUSTOM: { label: 'Individuell', icon: Clock, start: '', end: '', color: 'bg-secondary' },
};

export function ShiftForm({ shift, employees, locations, onClose }: ShiftFormProps) {
  const [formData, setFormData] = useState({
    startDate: '',
    endDate: '',
    singleDay: true,
    startTime: '',
    endTime: '',
    notes: '',
    selectedEmployees: [] as string[],
    locationId: '',
  });
  const [selectedShiftType, setSelectedShiftType] = useState<ShiftType>('DAY');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (shift) {
      setFormData({
        startDate: shift.date,
        endDate: shift.date,
        singleDay: true,
        startTime: shift.start_time,
        endTime: shift.end_time,
        notes: shift.notes || '',
        selectedEmployees: [shift.employee_id],
        locationId: shift.location_id,
      });
      setSelectedShiftType('CUSTOM');
    }
  }, [shift]);

  const handleShiftTypeSelect = (type: ShiftType) => {
    setSelectedShiftType(type);
    const preset = SHIFT_PRESETS[type];
    setFormData({
      ...formData,
      startTime: preset.start,
      endTime: preset.end,
    });
  };

  const toggleEmployee = (employeeId: string) => {
    setFormData(prev => ({
      ...prev,
      selectedEmployees: prev.selectedEmployees.includes(employeeId)
        ? prev.selectedEmployees.filter(id => id !== employeeId)
        : [...prev.selectedEmployees, employeeId],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (formData.selectedEmployees.length === 0) {
        throw new Error('Bitte wählen Sie mindestens einen Mitarbeiter aus');
      }

      const location = locations.find(l => l.id === formData.locationId);
      if (!location) throw new Error('Standort nicht gefunden');

      // Datumsbereich berechnen
      const dates = formData.singleDay
        ? [formData.startDate]
        : eachDayOfInterval({
            start: new Date(formData.startDate),
            end: new Date(formData.endDate),
          }).map(date => format(date, 'yyyy-MM-dd'));

      if (shift) {
        // Bearbeiten-Modus: Nur eine Schicht
        const { error: updateError } = await supabase
          .from('shifts')
          .update({
            date: formData.startDate,
            start_time: formData.startTime,
            end_time: formData.endTime,
            notes: formData.notes || null,
            employee_id: formData.selectedEmployees[0],
            location_id: formData.locationId,
          })
          .eq('id', shift.id);

        if (updateError) throw updateError;

        const hasChanged =
          shift.date !== formData.startDate ||
          shift.start_time !== formData.startTime ||
          shift.end_time !== formData.endTime ||
          shift.location_id !== formData.locationId;

        if (hasChanged) {
          await notifyShiftChanged(
            formData.selectedEmployees[0],
            {
              date: formData.startDate,
              startTime: formData.startTime,
              endTime: formData.endTime,
              locationName: location.name,
              locationAddress: location.address,
              notes: formData.notes,
            },
            'Datum, Uhrzeit oder Standort'
          );
        }

        toast.success('Schicht aktualisiert');
      } else {
        // Erstellen-Modus: Mehrere Schichten für mehrere Mitarbeiter und Tage
        const shiftsToCreate = [];

        for (const employeeId of formData.selectedEmployees) {
          for (const date of dates) {
            shiftsToCreate.push({
              date,
              start_time: formData.startTime,
              end_time: formData.endTime,
              notes: formData.notes || null,
              employee_id: employeeId,
              location_id: formData.locationId,
            });
          }
        }

        const { error: insertError } = await supabase
          .from('shifts')
          .insert(shiftsToCreate);

        if (insertError) throw insertError;

        // Benachrichtigungen an alle zugewiesenen Mitarbeiter senden
        for (const employeeId of formData.selectedEmployees) {
          await notifyShiftAssigned(employeeId, {
            date: formData.singleDay ? formData.startDate : `${formData.startDate} - ${formData.endDate}`,
            startTime: formData.startTime,
            endTime: formData.endTime,
            locationName: location.name,
            locationAddress: location.address,
            notes: formData.notes,
          });
        }

        const totalShifts = shiftsToCreate.length;
        toast.success(
          `${totalShifts} Schicht${totalShifts > 1 ? 'en' : ''} erstellt und Mitarbeiter benachrichtigt`
        );
      }

      onClose();
    } catch (err: any) {
      setError(err.message || 'Ein Fehler ist aufgetreten');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-primary text-white p-6 rounded-t-2xl flex justify-between items-center">
          <h3 className="text-2xl font-bold flex items-center space-x-2">
            <Calendar className="w-7 h-7" />
            <span>{shift ? 'Schicht bearbeiten' : 'Neue Schichten erstellen'}</span>
          </h3>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white hover:bg-white/10 p-2 rounded-lg transition"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Schichttyp-Auswahl */}
          {!shift && (
            <div>
              <label className="block text-sm font-bold text-gray-900 mb-3 flex items-center space-x-2">
                <Clock className="w-5 h-5 text-primary" />
                <span>Schichttyp</span>
              </label>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                {(Object.keys(SHIFT_PRESETS) as ShiftType[]).map((type) => {
                  const preset = SHIFT_PRESETS[type];
                  const Icon = preset.icon;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => handleShiftTypeSelect(type)}
                      className={`p-4 rounded-xl border-2 transition-all ${
                        selectedShiftType === type
                          ? 'border-primary bg-primary/5 shadow-md scale-105'
                          : 'border-gray-200 hover:border-gray-300 hover:shadow'
                      }`}
                    >
                      <div className={`w-12 h-12 ${preset.color} rounded-lg flex items-center justify-center mx-auto mb-2`}>
                        <Icon className="w-6 h-6 text-white" strokeWidth={2.5} />
                      </div>
                      <p className="text-sm font-semibold text-gray-900">{preset.label}</p>
                      {type !== 'CUSTOM' && (
                        <p className="text-xs text-gray-600 mt-1">
                          {preset.start} - {preset.end}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Datumsauswahl */}
          <div>
            <label className="block text-sm font-bold text-gray-900 mb-3 flex items-center space-x-2">
              <Calendar className="w-5 h-5 text-primary" />
              <span>Datum</span>
            </label>

            {!shift && (
              <div className="mb-4">
                <label className="flex items-center space-x-3 p-4 bg-gray-50 rounded-xl border border-gray-200 cursor-pointer hover:bg-gray-100 transition">
                  <input
                    type="checkbox"
                    checked={formData.singleDay}
                    onChange={(e) => setFormData({ ...formData, singleDay: e.target.checked, endDate: formData.startDate })}
                    className="w-5 h-5 text-primary rounded focus:ring-2 focus:ring-primary"
                  />
                  <div>
                    <p className="font-semibold text-gray-900">Nur Tagesschicht</p>
                    <p className="text-sm text-gray-600">Schicht findet nur an einem Tag statt</p>
                  </div>
                </label>
              </div>
            )}

            <div className={`grid ${formData.singleDay || shift ? 'grid-cols-1' : 'grid-cols-2'} gap-4`}>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {formData.singleDay || shift ? 'Datum' : 'Von'}
                </label>
                <input
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value, endDate: formData.singleDay ? e.target.value : formData.endDate })}
                  className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:ring-2 focus:ring-primary focus:border-primary transition"
                  required
                  disabled={loading}
                />
              </div>
              {!formData.singleDay && !shift && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Bis
                  </label>
                  <input
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    min={formData.startDate}
                    className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:ring-2 focus:ring-primary focus:border-primary transition"
                    required
                    disabled={loading}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Zeitauswahl */}
          <div>
            <label className="block text-sm font-bold text-gray-900 mb-3 flex items-center space-x-2">
              <Clock className="w-5 h-5 text-primary" />
              <span>Uhrzeit</span>
            </label>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Startzeit
                </label>
                <input
                  type="time"
                  value={formData.startTime}
                  onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                  className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:ring-2 focus:ring-primary focus:border-primary transition"
                  required
                  disabled={loading}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Endzeit
                </label>
                <input
                  type="time"
                  value={formData.endTime}
                  onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                  className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:ring-2 focus:ring-primary focus:border-primary transition"
                  required
                  disabled={loading}
                />
              </div>
            </div>
          </div>

          {/* Mitarbeiter-Auswahl */}
          <div>
            <label className="block text-sm font-bold text-gray-900 mb-3 flex items-center space-x-2">
              <Users className="w-5 h-5 text-primary" />
              <span>Mitarbeiter {!shift && `(${formData.selectedEmployees.length} ausgewählt)`}</span>
            </label>
            <div className="bg-gray-50 rounded-xl border-2 border-gray-200 p-4 max-h-64 overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {employees.map((emp) => (
                  <label
                    key={emp.id}
                    className={`flex items-center space-x-3 p-3 rounded-lg cursor-pointer transition ${
                      formData.selectedEmployees.includes(emp.id)
                        ? 'bg-primary/10 border-2 border-primary'
                        : 'bg-white border-2 border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={formData.selectedEmployees.includes(emp.id)}
                      onChange={() => !shift && toggleEmployee(emp.id)}
                      disabled={shift !== null || loading}
                      className="w-5 h-5 text-primary rounded focus:ring-2 focus:ring-primary"
                    />
                    <div className="flex items-center space-x-2 flex-1">
                      <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white font-semibold text-sm">
                        {emp.first_name?.[0]}{emp.last_name?.[0]}
                      </div>
                      <span className="font-medium text-gray-900">
                        {emp.first_name} {emp.last_name}
                      </span>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Standort */}
          <div>
            <label className="block text-sm font-bold text-gray-900 mb-3 flex items-center space-x-2">
              <MapPin className="w-5 h-5 text-primary" />
              <span>Standort</span>
            </label>
            <select
              value={formData.locationId}
              onChange={(e) => setFormData({ ...formData, locationId: e.target.value })}
              className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:ring-2 focus:ring-primary focus:border-primary transition"
              required
              disabled={loading}
            >
              <option value="">Standort auswählen</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name} - {loc.address}
                </option>
              ))}
            </select>
          </div>

          {/* Notizen */}
          <div>
            <label className="block text-sm font-bold text-gray-900 mb-3 flex items-center space-x-2">
              <FileText className="w-5 h-5 text-primary" />
              <span>Notizen (Optional)</span>
            </label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:ring-2 focus:ring-primary focus:border-primary transition"
              rows={3}
              disabled={loading}
              placeholder="Zusätzliche Informationen für die Mitarbeiter..."
            />
          </div>

          {error && (
            <div className="bg-error/10 border-2 border-error text-error px-4 py-3 rounded-lg text-sm font-medium">
              {error}
            </div>
          )}

          {/* Zusammenfassung */}
          {!shift && formData.selectedEmployees.length > 0 && formData.startDate && (
            <div className="bg-primary/5 border-2 border-primary/20 rounded-xl p-4">
              <h4 className="font-bold text-gray-900 mb-2">Zusammenfassung</h4>
              <p className="text-sm text-gray-700">
                Es werden <span className="font-bold text-primary">
                  {formData.selectedEmployees.length *
                    (formData.singleDay ? 1 :
                      Math.ceil((new Date(formData.endDate).getTime() - new Date(formData.startDate).getTime()) / (1000 * 60 * 60 * 24)) + 1
                    )
                  }
                </span> Schicht{formData.selectedEmployees.length > 1 || !formData.singleDay ? 'en' : ''} erstellt für{' '}
                <span className="font-bold text-primary">{formData.selectedEmployees.length}</span> Mitarbeiter
                {!formData.singleDay && (
                  <> über{' '}
                    <span className="font-bold text-primary">
                      {Math.ceil((new Date(formData.endDate).getTime() - new Date(formData.startDate).getTime()) / (1000 * 60 * 60 * 24)) + 1}
                    </span> Tag(e)
                  </>
                )}.
              </p>
            </div>
          )}

          {/* Buttons */}
          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 border-2 border-gray-300 rounded-xl text-gray-700 font-semibold hover:bg-gray-50 transition"
              disabled={loading}
            >
              Abbrechen
            </button>
            <button
              type="submit"
              className="flex-1 px-6 py-3 bg-primary text-white rounded-xl font-semibold hover:shadow-lg transition disabled:opacity-50"
              disabled={loading}
            >
              {loading ? 'Wird gespeichert...' : shift ? 'Aktualisieren' : 'Schichten erstellen'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
