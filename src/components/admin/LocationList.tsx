import { useState, useEffect } from 'react';
import { Edit2, Trash2, Plus, Map } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '../../lib/supabase';
import type { Location } from '../../types/database';
import { LocationForm } from './LocationForm';
import { LocationMap } from './LocationMap';

export function LocationList() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [editingLocation, setEditingLocation] = useState<Location | null>(null);

  useEffect(() => {
    loadLocations();
  }, []);

  const loadLocations = async () => {
    try {
      const { data, error } = await supabase
        .from('locations')
        .select('*')
        .order('name', { ascending: true });

      if (error) throw error;
      setLocations(data || []);
    } catch (err) {
      toast.error('Fehler beim Laden der Standorte');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Möchten Sie diesen Standort wirklich löschen?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('locations')
        .delete()
        .eq('id', id);

      if (error) throw error;
      toast.success('Standort erfolgreich gelöscht');
      await loadLocations();
    } catch (err) {
      toast.error('Fehler beim Löschen des Standorts');
      console.error(err);
    }
  };

  const handleEdit = (location: Location) => {
    setEditingLocation(location);
    setShowForm(true);
  };

  const handleAdd = () => {
    setEditingLocation(null);
    setShowForm(true);
  };

  const handleFormClose = () => {
    setShowForm(false);
    setEditingLocation(null);
    loadLocations();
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
        <h2 className="text-2xl font-bold text-gray-800">Standorte</h2>
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setShowMap(true)}
            className="flex items-center space-x-2 px-4 py-2 bg-secondary text-white rounded-lg hover:bg-secondary-dark transition shadow-lg"
          >
            <Map className="w-5 h-5" />
            <span>Karte anzeigen</span>
          </button>
          <button
            onClick={handleAdd}
            className="flex items-center space-x-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition shadow-lg"
          >
            <Plus className="w-5 h-5" />
            <span>Standort hinzufügen</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {locations.map((location) => (
          <div
            key={location.id}
            className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition"
          >
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-lg font-semibold text-gray-800">{location.name}</h3>
              <div className="flex space-x-2">
                <button
                  onClick={() => handleEdit(location)}
                  className="text-primary hover:text-primary-dark"
                >
                  <Edit2 className="w-5 h-5" />
                </button>
                <button
                  onClick={() => handleDelete(location.id)}
                  className="text-red-600 hover:text-red-900"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            </div>
            <p className="text-gray-600 text-sm mb-4">{location.address}</p>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location.address)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:text-primary-dark text-sm font-medium"
            >
              Auf Karte anzeigen →
            </a>
          </div>
        ))}
      </div>

      {locations.length === 0 && (
        <div className="bg-white rounded-lg shadow-md p-12 text-center">
          <p className="text-gray-600">Keine Standorte vorhanden</p>
        </div>
      )}

      {showForm && (
        <LocationForm
          location={editingLocation}
          onClose={handleFormClose}
        />
      )}

      {showMap && (
        <LocationMap onClose={() => setShowMap(false)} />
      )}
    </div>
  );
}
