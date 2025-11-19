import { useState, useEffect } from 'react';
import { Calendar, Plus, X, Clock, CheckCircle, XCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth';
import type { TimeOffRequestWithEmployee } from '../../types/database';
import { Card } from '../ui/Card';
import toast from 'react-hot-toast';

export function TimeOffRequests() {
  const { user } = useAuth();
  const [requests, setRequests] = useState<TimeOffRequestWithEmployee[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    type: 'VACATION' as 'VACATION' | 'SICK' | 'PERSONAL',
    startDate: '',
    endDate: '',
    reason: '',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    try {
      const { data, error } = await supabase
        .from('time_off_requests')
        .select(`
          *,
          employee:profiles!time_off_requests_employee_id_fkey(*),
          reviewer:profiles!time_off_requests_reviewed_by_fkey(*)
        `)
        .eq('employee_id', user?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setRequests(data || []);
    } catch (err) {
      console.error('Error loading requests:', err);
      toast.error('Fehler beim Laden der Anträge');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setSubmitting(true);
    try {
      const { error } = await supabase.from('time_off_requests').insert({
        employee_id: user.id,
        type: formData.type,
        start_date: formData.startDate,
        end_date: formData.endDate,
        reason: formData.reason || null,
        status: formData.type === 'SICK' ? 'APPROVED' : 'PENDING',
      });

      if (error) throw error;

      toast.success(
        formData.type === 'SICK'
          ? 'Krankmeldung erfolgreich eingereicht'
          : 'Antrag erfolgreich eingereicht'
      );

      setShowForm(false);
      setFormData({
        type: 'VACATION',
        startDate: '',
        endDate: '',
        reason: '',
      });
      loadRequests();
    } catch (err: any) {
      toast.error(err.message || 'Fehler beim Einreichen des Antrags');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Möchten Sie diesen Antrag wirklich löschen?')) return;

    try {
      const { error } = await supabase
        .from('time_off_requests')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast.success('Antrag gelöscht');
      loadRequests();
    } catch (err) {
      toast.error('Fehler beim Löschen des Antrags');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDING':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-warning/20 text-warning">
            <Clock className="w-3 h-3 mr-1" />
            Ausstehend
          </span>
        );
      case 'APPROVED':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-success/20 text-success">
            <CheckCircle className="w-3 h-3 mr-1" />
            Genehmigt
          </span>
        );
      case 'REJECTED':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-error/20 text-error">
            <XCircle className="w-3 h-3 mr-1" />
            Abgelehnt
          </span>
        );
      default:
        return null;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'VACATION':
        return 'Urlaub';
      case 'SICK':
        return 'Krankheit';
      case 'PERSONAL':
        return 'Persönlich';
      default:
        return type;
    }
  };

  const calculateDays = (startDate: string, endDate: string) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    return diff;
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
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Abwesenheiten</h2>
          <p className="text-sm text-gray-600 mt-1">
            Urlaub, Krankmeldungen und persönliche Abwesenheiten
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center space-x-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition shadow-lg"
        >
          <Plus className="w-5 h-5" />
          <span>Neuer Antrag</span>
        </button>
      </div>

      {/* Request Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <Card className="max-w-md w-full">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-gray-800">Neuer Antrag</h3>
              <button
                onClick={() => setShowForm(false)}
                className="text-gray-400 hover:text-gray-600 transition"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Art
                </label>
                <select
                  value={formData.type}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      type: e.target.value as 'VACATION' | 'SICK' | 'PERSONAL',
                    })
                  }
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary focus:border-transparent"
                  required
                >
                  <option value="VACATION">Urlaub</option>
                  <option value="SICK">Krankmeldung</option>
                  <option value="PERSONAL">Persönlicher Tag</option>
                </select>
                {formData.type === 'SICK' && (
                  <p className="mt-2 text-sm text-info">
                    ℹ️ Krankmeldungen werden automatisch genehmigt
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Von
                </label>
                <input
                  type="date"
                  value={formData.startDate}
                  onChange={(e) =>
                    setFormData({ ...formData, startDate: e.target.value })
                  }
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Bis
                </label>
                <input
                  type="date"
                  value={formData.endDate}
                  onChange={(e) =>
                    setFormData({ ...formData, endDate: e.target.value })
                  }
                  min={formData.startDate}
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary focus:border-transparent"
                  required
                />
              </div>

              {formData.startDate && formData.endDate && (
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-sm text-gray-700">
                    <span className="font-semibold">
                      {calculateDays(formData.startDate, formData.endDate)} Tag(e)
                    </span>
                  </p>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Grund (optional)
                </label>
                <textarea
                  value={formData.reason}
                  onChange={(e) =>
                    setFormData({ ...formData, reason: e.target.value })
                  }
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary focus:border-transparent"
                  rows={3}
                  placeholder="Optional: Begründung für den Antrag"
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition"
                  disabled={submitting}
                >
                  Abbrechen
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition disabled:opacity-50"
                  disabled={submitting}
                >
                  {submitting ? 'Wird gesendet...' : 'Einreichen'}
                </button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Requests List */}
      {requests.length === 0 ? (
        <Card>
          <div className="text-center py-12">
            <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600">Noch keine Anträge vorhanden</p>
            <p className="text-sm text-gray-500 mt-2">
              Erstellen Sie Ihren ersten Antrag über den Button oben
            </p>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {requests.map((request) => (
            <Card key={request.id} hover>
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-semibold text-gray-900">
                      {getTypeLabel(request.type)}
                    </h3>
                    {getStatusBadge(request.status)}
                  </div>

                  <div className="space-y-1 text-sm text-gray-600">
                    <p>
                      <span className="font-medium">Zeitraum:</span>{' '}
                      {new Date(request.start_date).toLocaleDateString('de-DE')} -{' '}
                      {new Date(request.end_date).toLocaleDateString('de-DE')}
                      {' '}({calculateDays(request.start_date, request.end_date)} Tag(e))
                    </p>

                    {request.reason && (
                      <p>
                        <span className="font-medium">Grund:</span> {request.reason}
                      </p>
                    )}

                    {request.admin_notes && (
                      <p className="text-info">
                        <span className="font-medium">Admin-Notiz:</span>{' '}
                        {request.admin_notes}
                      </p>
                    )}

                    {request.reviewed_at && (
                      <p className="text-xs text-gray-500">
                        {request.status === 'APPROVED' ? 'Genehmigt' : 'Abgelehnt'} am{' '}
                        {new Date(request.reviewed_at).toLocaleDateString('de-DE')}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {request.status === 'PENDING' && (
                    <button
                      onClick={() => handleDelete(request.id)}
                      className="px-4 py-2 text-error hover:bg-error/10 rounded-lg transition"
                    >
                      Löschen
                    </button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
