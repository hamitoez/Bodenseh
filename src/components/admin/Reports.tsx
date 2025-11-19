import { useState, useEffect } from 'react';
import { Calendar, Download, TrendingUp, Users, MapPin, Clock } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { ShiftWithDetails } from '../../types/database';
import { Card } from '../ui/Card';
import toast from 'react-hot-toast';

interface EmployeeStats {
  employeeId: string;
  employeeName: string;
  totalHours: number;
  totalShifts: number;
  locations: string[];
}

interface LocationStats {
  locationId: string;
  locationName: string;
  totalShifts: number;
  totalHours: number;
  employeeCount: number;
}

export function Reports() {
  const [startDate, setStartDate] = useState(() => {
    const date = new Date();
    date.setMonth(date.getMonth() - 1);
    return date.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [shifts, setShifts] = useState<ShiftWithDetails[]>([]);
  const [employeeStats, setEmployeeStats] = useState<EmployeeStats[]>([]);
  const [locationStats, setLocationStats] = useState<LocationStats[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadReports();
  }, [startDate, endDate]);

  const loadReports = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('shifts')
        .select(`
          *,
          employee:profiles!shifts_employee_id_fkey(*),
          location:locations(*)
        `)
        .gte('date', startDate)
        .lte('date', endDate)
        .order('date', { ascending: true });

      if (error) throw error;

      setShifts(data || []);
      calculateEmployeeStats(data || []);
      calculateLocationStats(data || []);
    } catch (err) {
      console.error('Error loading reports:', err);
      toast.error('Fehler beim Laden der Berichte');
    } finally {
      setLoading(false);
    }
  };

  const calculateHours = (startTime: string, endTime: string): number => {
    const [startHour, startMin] = startTime.split(':').map(Number);
    const [endHour, endMin] = endTime.split(':').map(Number);

    const startMinutes = startHour * 60 + startMin;
    const endMinutes = endHour * 60 + endMin;

    return (endMinutes - startMinutes) / 60;
  };

  const calculateEmployeeStats = (shiftsData: ShiftWithDetails[]) => {
    const statsMap = new Map<string, EmployeeStats>();

    shiftsData.forEach(shift => {
      const key = shift.employee_id;
      const hours = calculateHours(shift.start_time, shift.end_time);

      if (!statsMap.has(key)) {
        statsMap.set(key, {
          employeeId: shift.employee_id,
          employeeName: `${shift.employee.first_name} ${shift.employee.last_name}`,
          totalHours: 0,
          totalShifts: 0,
          locations: [],
        });
      }

      const stats = statsMap.get(key)!;
      stats.totalHours += hours;
      stats.totalShifts += 1;

      if (!stats.locations.includes(shift.location.name)) {
        stats.locations.push(shift.location.name);
      }
    });

    const sortedStats = Array.from(statsMap.values()).sort(
      (a, b) => b.totalHours - a.totalHours
    );

    setEmployeeStats(sortedStats);
  };

  const calculateLocationStats = (shiftsData: ShiftWithDetails[]) => {
    const statsMap = new Map<string, LocationStats>();

    shiftsData.forEach(shift => {
      const key = shift.location_id;
      const hours = calculateHours(shift.start_time, shift.end_time);

      if (!statsMap.has(key)) {
        statsMap.set(key, {
          locationId: shift.location_id,
          locationName: shift.location.name,
          totalShifts: 0,
          totalHours: 0,
          employeeCount: 0,
        });
      }

      const stats = statsMap.get(key)!;
      stats.totalShifts += 1;
      stats.totalHours += hours;
    });

    // Count unique employees per location
    statsMap.forEach((stats, locationId) => {
      const uniqueEmployees = new Set(
        shiftsData
          .filter(s => s.location_id === locationId)
          .map(s => s.employee_id)
      );
      stats.employeeCount = uniqueEmployees.size;
    });

    const sortedStats = Array.from(statsMap.values()).sort(
      (a, b) => b.totalShifts - a.totalShifts
    );

    setLocationStats(sortedStats);
  };

  const exportToCSV = () => {
    const csvData: string[] = [];

    // Header
    csvData.push('Bericht: Arbeitsstunden pro Mitarbeiter');
    csvData.push(`Zeitraum: ${new Date(startDate).toLocaleDateString('de-DE')} - ${new Date(endDate).toLocaleDateString('de-DE')}`);
    csvData.push('');
    csvData.push('Mitarbeiter,Gesamtstunden,Anzahl Schichten,Standorte');

    // Employee data
    employeeStats.forEach(stat => {
      csvData.push(
        `"${stat.employeeName}",${stat.totalHours.toFixed(2)},${stat.totalShifts},"${stat.locations.join(', ')}"`
      );
    });

    csvData.push('');
    csvData.push('');
    csvData.push('Bericht: Standort-Auslastung');
    csvData.push('Standort,Anzahl Schichten,Gesamtstunden,Anzahl Mitarbeiter');

    // Location data
    locationStats.forEach(stat => {
      csvData.push(
        `"${stat.locationName}",${stat.totalShifts},${stat.totalHours.toFixed(2)},${stat.employeeCount}`
      );
    });

    // Create and download
    const csvContent = csvData.join('\n');
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    link.setAttribute('href', url);
    link.setAttribute('download', `bericht_${startDate}_${endDate}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast.success('Bericht erfolgreich exportiert');
  };

  const getTotalHours = () => {
    return employeeStats.reduce((sum, stat) => sum + stat.totalHours, 0);
  };

  const getTotalShifts = () => {
    return shifts.length;
  };

  const getUniqueEmployees = () => {
    return new Set(shifts.map(s => s.employee_id)).size;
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
        <h2 className="text-2xl font-bold text-gray-800">Berichte & Statistiken</h2>
        <button
          onClick={exportToCSV}
          className="flex items-center space-x-2 px-4 py-2 bg-success text-white rounded-lg hover:bg-success/90 transition shadow-lg"
        >
          <Download className="w-5 h-5" />
          <span>Als CSV exportieren</span>
        </button>
      </div>

      {/* Date Range Filter */}
      <Card>
        <div className="flex items-center space-x-2 mb-4">
          <Calendar className="w-5 h-5 text-gray-600" />
          <h3 className="font-semibold text-gray-800">Zeitraum</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Von
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Bis
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary focus:border-transparent"
            />
          </div>
        </div>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-primary/5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Gesamtstunden</p>
              <p className="text-3xl font-bold text-primary">{getTotalHours().toFixed(1)}h</p>
            </div>
            <div className="p-3 bg-primary rounded-lg">
              <Clock className="w-8 h-8 text-white" />
            </div>
          </div>
        </Card>

        <Card className="bg-secondary/5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Schichten gesamt</p>
              <p className="text-3xl font-bold text-secondary">{getTotalShifts()}</p>
            </div>
            <div className="p-3 bg-secondary rounded-lg">
              <TrendingUp className="w-8 h-8 text-white" />
            </div>
          </div>
        </Card>

        <Card className="bg-primary/5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Aktive Mitarbeiter</p>
              <p className="text-3xl font-bold text-primary">{getUniqueEmployees()}</p>
            </div>
            <div className="p-3 bg-primary rounded-lg">
              <Users className="w-8 h-8 text-white" />
            </div>
          </div>
        </Card>
      </div>

      {/* Employee Statistics */}
      <Card>
        <div className="flex items-center space-x-2 mb-4">
          <Users className="w-5 h-5 text-gray-600" />
          <h3 className="font-semibold text-gray-800">Arbeitsstunden pro Mitarbeiter</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Mitarbeiter
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Gesamtstunden
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Schichten
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Ø Stunden/Schicht
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Standorte
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {employeeStats.map((stat) => (
                <tr key={stat.employeeId} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {stat.employeeName}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900 font-semibold">
                      {stat.totalHours.toFixed(1)}h
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-600">{stat.totalShifts}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-600">
                      {(stat.totalHours / stat.totalShifts).toFixed(1)}h
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-600">
                      {stat.locations.join(', ')}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {employeeStats.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            Keine Daten für den ausgewählten Zeitraum
          </div>
        )}
      </Card>

      {/* Location Statistics */}
      <Card>
        <div className="flex items-center space-x-2 mb-4">
          <MapPin className="w-5 h-5 text-gray-600" />
          <h3 className="font-semibold text-gray-800">Standort-Auslastung</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Standort
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Schichten
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Gesamtstunden
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Mitarbeiter
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Ø Stunden/Schicht
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {locationStats.map((stat) => (
                <tr key={stat.locationId} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {stat.locationName}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-600">{stat.totalShifts}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900 font-semibold">
                      {stat.totalHours.toFixed(1)}h
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-600">{stat.employeeCount}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-600">
                      {(stat.totalHours / stat.totalShifts).toFixed(1)}h
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {locationStats.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            Keine Daten für den ausgewählten Zeitraum
          </div>
        )}
      </Card>
    </div>
  );
}
