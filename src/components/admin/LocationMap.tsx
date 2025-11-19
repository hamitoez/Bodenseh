import { useState, useEffect } from 'react';
import { X, MapPin } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { Location } from '../../types/database';

interface LocationMapProps {
  onClose: () => void;
}

export function LocationMap({ onClose }: LocationMapProps) {
  const [locations, setLocations] = useState<Location[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null);
  const [loading, setLoading] = useState(true);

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
      if (data && data.length > 0) {
        setSelectedLocation(data[0]);
      }
    } catch (err) {
      console.error('Error loading locations:', err);
    } finally {
      setLoading(false);
    }
  };

  const getMapUrl = (location: Location) => {
    const query = encodeURIComponent(location.address);
    return `https://www.google.com/maps/embed/v1/place?key=AIzaSyBFw0Qbyq9zTFTd-tUY6dZWTgaQzuU17R8&q=${query}&zoom=15`;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-primary text-white">
          <h2 className="text-2xl font-bold flex items-center space-x-3">
            <MapPin className="w-7 h-7" />
            <span>Standorte auf der Karte</span>
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white hover:bg-opacity-20 rounded-lg transition"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center items-center h-96">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          </div>
        ) : (
          <div className="flex flex-col md:flex-row h-[600px]">
            <div className="w-full md:w-1/3 bg-gray-50 border-r border-gray-200 overflow-y-auto">
              <div className="p-4">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">
                  Standorte ({locations.length})
                </h3>
                <div className="space-y-2">
                  {locations.map((location) => (
                    <button
                      key={location.id}
                      onClick={() => setSelectedLocation(location)}
                      className={`w-full text-left p-4 rounded-lg transition ${
                        selectedLocation?.id === location.id
                          ? 'bg-primary text-white shadow-lg'
                          : 'bg-white hover:bg-gray-100'
                      }`}
                    >
                      <div className="flex items-start space-x-3">
                        <MapPin
                          className={`w-5 h-5 mt-0.5 flex-shrink-0 ${
                            selectedLocation?.id === location.id
                              ? 'text-white'
                              : 'text-primary'
                          }`}
                        />
                        <div className="flex-1 min-w-0">
                          <p
                            className={`font-semibold truncate ${
                              selectedLocation?.id === location.id
                                ? 'text-white'
                                : 'text-gray-900'
                            }`}
                          >
                            {location.name}
                          </p>
                          <p
                            className={`text-sm truncate ${
                              selectedLocation?.id === location.id
                                ? 'text-red-100'
                                : 'text-gray-600'
                            }`}
                          >
                            {location.address}
                          </p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="w-full md:w-2/3 relative">
              {selectedLocation ? (
                <>
                  <div className="absolute top-4 left-4 right-4 z-10 bg-white rounded-lg shadow-lg p-4">
                    <h4 className="font-bold text-gray-900 text-lg">
                      {selectedLocation.name}
                    </h4>
                    <p className="text-gray-600 text-sm mt-1">
                      {selectedLocation.address}
                    </p>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                        selectedLocation.address
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center space-x-2 mt-3 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition text-sm font-medium"
                    >
                      <MapPin className="w-4 h-4" />
                      <span>In Google Maps öffnen</span>
                    </a>
                  </div>
                  <iframe
                    title={`Map of ${selectedLocation.name}`}
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    loading="lazy"
                    allowFullScreen
                    src={getMapUrl(selectedLocation)}
                    className="w-full h-full"
                  />
                </>
              ) : (
                <div className="flex items-center justify-center h-full text-gray-500">
                  <div className="text-center">
                    <MapPin className="w-16 h-16 mx-auto mb-4 text-gray-400" />
                    <p>Wählen Sie einen Standort aus der Liste</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="p-4 border-t border-gray-200 bg-gray-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-secondary text-white rounded-lg hover:bg-secondary-dark transition font-medium"
          >
            Schließen
          </button>
        </div>
      </div>
    </div>
  );
}
