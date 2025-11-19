import { useState, useEffect } from 'react';
import { Clock, CheckCircle, XCircle, Calendar, Filter } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth';
import type { TimeOffRequestWithEmployee } from '../../types/database';
import { Card } from '../ui/Card';
import toast from 'react-hot-toast';

export function TimeOffApproval() {
  const { user } = useAuth();
  const [requests, setRequests] = useState<TimeOffRequestWithEmployee[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('PENDING');
  const [selectedRequest, setSelectedRequest] = useState<TimeOffRequestWithEmployee | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    loadRequests();
  }, [filter]);

  const loadRequests = async () => {
    try {
      let query = supabase
        .from('time_off_requests')
        .select(`
          *,
          employee:profiles!time_off_requests_employee_id_fkey(*),
          reviewer:profiles!time_off_requests_reviewed_by_fkey(*)
        `)
        .order('created_at', { ascending: false });

      if (filter !== 'ALL') {
        query = query.eq('status', filter);
      }

      const { data, error } = await query;

      if (error) throw error;
      setRequests(data || []);
    } catch (err) {
      console.error('Error loading requests:', err);
      toast.error('Fehler beim Laden der Anträge');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (requestId: string) => {
    if (!user) return;

    setProcessing(true);
    try {
      const { error } = await supabase
        .from('time_off_requests')
        .update({
          status: 'APPROVED',
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString(),
          admin_notes: adminNotes || null,
        })
        .eq('id', requestId);

      if (error) throw error;

      toast.success('Antrag genehmigt');
      setSelectedRequest(null);
      setAdminNotes('');
      loadRequests();
    } catch (err) {
      toast.error('Fehler beim Genehmigen');
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async (requestId: string) => {
    if (!user) return;
    if (!adminNotes.trim()) {
      toast.error('Bitte geben Sie einen Ablehnungsgrund an');
      return;
    }

    setProcessing(true);
    try {
      const { error } = await supabase
        .from('time_off_requests')
        .update({
          status: 'REJECTED',
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString(),
          admin_notes: adminNotes,
        })
        .eq('id', requestId);

      if (error) throw error;

      toast.success('Antrag abgelehnt');
      setSelectedRequest(null);
      setAdminNotes('');
      loadRequests();
    } catch (err) {
      toast.error('Fehler beim Ablehnen');
    } finally {
      setProcessing(false);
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

  const getPendingCount = () => {
    return requests.filter((r) => r.status === 'PENDING').length;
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
          <h2 className="text-2xl font-bold text-gray-800">Abwesenheits-Genehmigungen</h2>
          <p className="text-sm text-gray-600 mt-1">
            {filter === 'PENDING' && getPendingCount() > 0 && (
              <span className="font-semibold text-warning">
                {getPendingCount()} ausstehende Anträge
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Filter */}
      <Card>
        <div className="flex items-center space-x-2 mb-4">
          <Filter className="w-5 h-5 text-gray-600" />
          <h3 className="font-semibold text-gray-800">Filter</h3>
        </div>
        <div className="flex flex-wrap gap-2">
          {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status as any)}
              className={`px-4 py-2 rounded-lg transition ${
                filter === status
                  ? 'bg-primary text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {status === 'ALL' && 'Alle'}
              {status === 'PENDING' && 'Ausstehend'}
              {status === 'APPROVED' && 'Genehmigt'}
              {status === 'REJECTED' && 'Abgelehnt'}
            </button>
          ))}
        </div>
      </Card>

      {/* Requests List */}
      {requests.length === 0 ? (
        <Card>
          <div className="text-center py-12">
            <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600">
              {filter === 'PENDING'
                ? 'Keine ausstehenden Anträge'
                : 'Keine Anträge gefunden'}
            </p>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {requests.map((request) => (
            <Card key={request.id} hover>
              <div className="space-y-4">
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <h3 className="font-semibold text-lg text-gray-900">
                        {request.employee.first_name} {request.employee.last_name}
                      </h3>
                      {getStatusBadge(request.status)}
                    </div>

                    <div className="space-y-2 text-sm">
                      <div className="flex items-start gap-2">
                        <span className="font-medium text-gray-700 min-w-24">Art:</span>
                        <span className="text-gray-900">{getTypeLabel(request.type)}</span>
                      </div>

                      <div className="flex items-start gap-2">
                        <span className="font-medium text-gray-700 min-w-24">Zeitraum:</span>
                        <span className="text-gray-900">
                          {new Date(request.start_date).toLocaleDateString('de-DE')} -{' '}
                          {new Date(request.end_date).toLocaleDateString('de-DE')}
                          {' '}
                          <span className="text-gray-600">
                            ({calculateDays(request.start_date, request.end_date)} Tag(e))
                          </span>
                        </span>
                      </div>

                      {request.reason && (
                        <div className="flex items-start gap-2">
                          <span className="font-medium text-gray-700 min-w-24">Grund:</span>
                          <span className="text-gray-900">{request.reason}</span>
                        </div>
                      )}

                      {request.admin_notes && (
                        <div className="flex items-start gap-2">
                          <span className="font-medium text-gray-700 min-w-24">Admin-Notiz:</span>
                          <span className="text-info">{request.admin_notes}</span>
                        </div>
                      )}

                      <div className="flex items-start gap-2 text-xs text-gray-500">
                        <span className="font-medium min-w-24">Eingereicht:</span>
                        <span>
                          {new Date(request.created_at).toLocaleDateString('de-DE')}{' '}
                          {new Date(request.created_at).toLocaleTimeString('de-DE', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>

                      {request.reviewed_at && request.reviewer && (
                        <div className="flex items-start gap-2 text-xs text-gray-500">
                          <span className="font-medium min-w-24">
                            {request.status === 'APPROVED' ? 'Genehmigt' : 'Abgelehnt'}:
                          </span>
                          <span>
                            {new Date(request.reviewed_at).toLocaleDateString('de-DE')}{' '}
                            von {request.reviewer.first_name} {request.reviewer.last_name}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {request.status === 'PENDING' && (
                    <div className="flex flex-col gap-2 md:ml-4">
                      <button
                        onClick={() => {
                          setSelectedRequest(request);
                          setAdminNotes('');
                        }}
                        className="flex items-center justify-center gap-2 px-4 py-2 bg-success text-white rounded-lg hover:bg-success/90 transition"
                      >
                        <CheckCircle className="w-4 h-4" />
                        Genehmigen
                      </button>
                      <button
                        onClick={() => {
                          setSelectedRequest(request);
                          setAdminNotes('');
                        }}
                        className="flex items-center justify-center gap-2 px-4 py-2 bg-error text-white rounded-lg hover:bg-error/90 transition"
                      >
                        <XCircle className="w-4 h-4" />
                        Ablehnen
                      </button>
                    </div>
                  )}
                </div>

                {/* Review Modal */}
                {selectedRequest?.id === request.id && (
                  <div className="border-t border-gray-200 pt-4 mt-4">
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Admin-Notiz {request.status === 'PENDING' ? '(optional)' : '(erforderlich bei Ablehnung)'}
                        </label>
                        <textarea
                          value={adminNotes}
                          onChange={(e) => setAdminNotes(e.target.value)}
                          className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary focus:border-transparent"
                          rows={3}
                          placeholder="Optionale Notiz für den Mitarbeiter..."
                        />
                      </div>

                      <div className="flex gap-3">
                        <button
                          onClick={() => handleApprove(request.id)}
                          disabled={processing}
                          className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-success text-white rounded-lg hover:bg-success/90 transition disabled:opacity-50"
                        >
                          <CheckCircle className="w-4 h-4" />
                          {processing ? 'Wird verarbeitet...' : 'Genehmigen'}
                        </button>
                        <button
                          onClick={() => handleReject(request.id)}
                          disabled={processing}
                          className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-error text-white rounded-lg hover:bg-error/90 transition disabled:opacity-50"
                        >
                          <XCircle className="w-4 h-4" />
                          {processing ? 'Wird verarbeitet...' : 'Ablehnen'}
                        </button>
                        <button
                          onClick={() => {
                            setSelectedRequest(null);
                            setAdminNotes('');
                          }}
                          disabled={processing}
                          className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
                        >
                          Abbrechen
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
