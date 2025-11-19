import { useState, useEffect } from 'react';
import { Mail, Bell as BellIcon, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabase';
import type { NotificationSettings as Settings } from '../types/database';

export function NotificationSettings() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('notification_settings')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        // Erstelle Default-Einstellungen
        const { data: newSettings, error: createError } = await supabase
          .from('notification_settings')
          .insert({ user_id: user.id })
          .select()
          .single();

        if (createError) throw createError;
        setSettings(newSettings);
      } else {
        setSettings(data);
      }
    } catch (error) {
      console.error('Error loading settings:', error);
      toast.error('Fehler beim Laden der Einstellungen');
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    if (!settings) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('notification_settings')
        .update({
          email_enabled: settings.email_enabled,
          email_shift_assigned: settings.email_shift_assigned,
          email_shift_reminder: settings.email_shift_reminder,
          email_shift_changed: settings.email_shift_changed,
          in_app_enabled: settings.in_app_enabled,
        })
        .eq('id', settings.id);

      if (error) throw error;

      toast.success('Einstellungen gespeichert');
    } catch (error) {
      console.error('Error saving settings:', error);
      toast.error('Fehler beim Speichern');
    } finally {
      setSaving(false);
    }
  };

  const updateSetting = (key: keyof Settings, value: boolean) => {
    if (!settings) return;
    setSettings({ ...settings, [key]: value });
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!settings) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Fehler beim Laden der Einstellungen</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl shadow-xl p-8 border border-gray-200">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Benachrichtigungs-Einstellungen</h1>
        <p className="text-gray-600">
          Verwalte deine Benachrichtigungspräferenzen
        </p>
      </div>

      {/* In-App Benachrichtigungen */}
      <div className="bg-white rounded-3xl shadow-xl p-8 border border-gray-200">
        <div className="flex items-center space-x-3 mb-6">
          <div className="bg-primary p-3 rounded-2xl shadow-lg">
            <BellIcon className="w-6 h-6 text-white" strokeWidth={3} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">In-App Benachrichtigungen</h2>
            <p className="text-sm text-gray-600">Benachrichtigungen in der Anwendung</p>
          </div>
        </div>

        <div className="space-y-4">
          <SettingToggle
            label="In-App Benachrichtigungen aktivieren"
            description="Zeige Benachrichtigungen in der Anwendung an"
            checked={settings.in_app_enabled}
            onChange={(checked) => updateSetting('in_app_enabled', checked)}
          />
        </div>
      </div>

      {/* Email-Benachrichtigungen */}
      <div className="bg-white rounded-3xl shadow-xl p-8 border border-gray-200">
        <div className="flex items-center space-x-3 mb-6">
          <div className="bg-secondary p-3 rounded-2xl shadow-lg">
            <Mail className="w-6 h-6 text-white" strokeWidth={3} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">Email-Benachrichtigungen</h2>
            <p className="text-sm text-gray-600">Erhalte wichtige Updates per Email</p>
          </div>
        </div>

        <div className="space-y-4">
          <SettingToggle
            label="Email-Benachrichtigungen aktivieren"
            description="Erhalte Benachrichtigungen per Email"
            checked={settings.email_enabled}
            onChange={(checked) => updateSetting('email_enabled', checked)}
          />

          {settings.email_enabled && (
            <div className="ml-6 pl-6 border-l-2 border-gray-200 space-y-4">
              <SettingToggle
                label="Neue Schicht zugewiesen"
                description="Benachrichtigung wenn dir eine neue Schicht zugewiesen wird"
                checked={settings.email_shift_assigned}
                onChange={(checked) => updateSetting('email_shift_assigned', checked)}
              />

              <SettingToggle
                label="Erinnerung 24 Stunden vorher"
                description="Erinnerung einen Tag vor deiner Schicht"
                checked={settings.email_shift_reminder}
                onChange={(checked) => updateSetting('email_shift_reminder', checked)}
              />

              <SettingToggle
                label="Schicht wurde geändert"
                description="Benachrichtigung bei Änderungen an deinen Schichten"
                checked={settings.email_shift_changed}
                onChange={(checked) => updateSetting('email_shift_changed', checked)}
              />
            </div>
          )}
        </div>
      </div>

      {/* Info Box */}
      <div className="bg-blue-50 border-2 border-blue-200 rounded-2xl p-6">
        <div className="flex items-start space-x-3">
          <BellIcon className="w-5 h-5 text-blue-600 mt-0.5" />
          <div>
            <h3 className="font-semibold text-blue-900 mb-1">Hinweis zu Push-Benachrichtigungen</h3>
            <p className="text-sm text-blue-800">
              Push-Benachrichtigungen werden derzeit vorbereitet und stehen in Kürze zur Verfügung.
              Du wirst automatisch benachrichtigt, sobald diese Funktion aktiviert ist.
            </p>
          </div>
        </div>
      </div>

      {/* Speichern Button */}
      <div className="flex justify-end">
        <button
          onClick={saveSettings}
          disabled={saving}
          className="flex items-center space-x-2 px-8 py-4 bg-primary text-white rounded-xl hover:shadow-lg transition-all duration-300 font-bold text-lg disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Save className="w-5 h-5" />
          <span>{saving ? 'Wird gespeichert...' : 'Einstellungen speichern'}</span>
        </button>
      </div>
    </div>
  );
}

interface SettingToggleProps {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function SettingToggle({ label, description, checked, onChange }: SettingToggleProps) {
  return (
    <div className="flex items-start justify-between p-4 bg-white rounded-2xl border-2 border-gray-200 hover:border-gray-300 transition-colors">
      <div className="flex-1">
        <label className="block font-semibold text-gray-900 mb-1 cursor-pointer">
          {label}
        </label>
        <p className="text-sm text-gray-600">{description}</p>
      </div>

      <button
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-7 w-12 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 ${
          checked ? 'bg-primary' : 'bg-gray-200'
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}
