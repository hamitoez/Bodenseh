# Benachrichtigungssystem - Bodenseh Schichtverwaltung

## Übersicht

Die Bodenseh-App verfügt jetzt über ein vollständiges Benachrichtigungssystem mit:
- ✅ In-App Benachrichtigungen (Realtime)
- ✅ Notification Bell mit Badge in der Navbar
- ✅ Dedizierte Benachrichtigungs-Seite
- ✅ Einstellungs-Seite
- ✅ Edge Function für Benachrichtigungsversand
- ✅ Automatische Benachrichtigungen bei Schicht-Events

## Datenbank-Struktur

### Tabellen

#### `notifications`
- `id` - UUID
- `user_id` - Referenz zu profiles
- `type` - Art der Benachrichtigung (SHIFT_ASSIGNED, SHIFT_CHANGED, etc.)
- `title` - Titel
- `message` - Nachricht
- `read` - Boolean (gelesen/ungelesen)
- `action_url` - Optional: Link zur relevanten Seite
- `metadata` - JSONB für zusätzliche Daten
- `created_at` - Zeitstempel

#### `notification_settings`
- `id` - UUID
- `user_id` - Referenz zu profiles (unique)
- `email_enabled` - Email-Benachrichtigungen aktiviert
- `email_shift_assigned` - Email bei neuer Schicht
- `email_shift_reminder` - Email-Erinnerung 24h vorher
- `email_shift_changed` - Email bei Schichtänderung
- `in_app_enabled` - In-App Benachrichtigungen aktiviert
- `updated_at` - Zeitstempel

### RLS (Row Level Security)

- ✅ User können nur eigene Benachrichtigungen sehen
- ✅ User können nur eigene Einstellungen ändern
- ✅ Admins können Benachrichtigungen für alle erstellen
- ✅ Service Role kann Benachrichtigungen erstellen (für automatische Systeme)

## Features

### 1. Notification Bell (Navbar)

**Komponente**: `src/components/NotificationBell.tsx`

- Badge mit Anzahl ungelesener Benachrichtigungen
- Dropdown mit den letzten 5 Benachrichtigungen
- Realtime-Updates via Supabase
- Aktionen: Als gelesen markieren, Löschen
- Link zu vollständiger Benachrichtigungs-Seite

### 2. Notification Center

**Komponente**: `src/components/NotificationCenter.tsx`

**Route**: `/notifications` (über `currentView` in App.tsx)

Features:
- Alle Benachrichtigungen anzeigen
- Filter: Alle / Ungelesen
- Als gelesen markieren (einzeln oder alle)
- Benachrichtigungen löschen
- Zeitstempel (formatiert mit date-fns)
- Icons je nach Benachrichtigungstyp

### 3. Notification Settings

**Komponente**: `src/components/NotificationSettings.tsx`

**Route**: `/notification-settings` (über `currentView` in App.tsx)

Einstellungen:
- ✅ In-App Benachrichtigungen aktivieren/deaktivieren
- ✅ Email-Benachrichtigungen (vorbereitet für zukünftige Implementierung)
  - Neue Schicht zugewiesen
  - Erinnerung 24h vorher
  - Schicht geändert

### 4. Custom Hook

**Hook**: `src/hooks/useNotifications.ts`

Funktionen:
- `notifications` - Array aller Benachrichtigungen
- `unreadCount` - Anzahl ungelesener Benachrichtigungen
- `loading` - Ladezustand
- `markAsRead(id)` - Benachrichtigung als gelesen markieren
- `markAllAsRead()` - Alle als gelesen markieren
- `deleteNotification(id)` - Benachrichtigung löschen
- `refresh()` - Benachrichtigungen neu laden

Realtime-Updates:
- Automatische Updates via Supabase Realtime
- Polling als Fallback (alle 30 Sekunden)

## Benachrichtigungstypen

```typescript
type NotificationType =
  | 'SHIFT_ASSIGNED'        // Neue Schicht zugewiesen
  | 'SHIFT_REMINDER'        // 24h vor Schicht (TODO: Cron-Job)
  | 'SHIFT_CHANGED'         // Schicht geändert
  | 'SHIFT_CANCELLED'       // Schicht abgesagt/gelöscht
  | 'EMPLOYEE_SICK'         // Krankmeldung (TODO)
  | 'SHIFT_UNASSIGNED'      // Unbesetzte Schicht (TODO: Admin-Warnung)
  | 'SYSTEM';               // System-Benachrichtigung
```

## Integration in Shift-Workflow

### Schicht erstellen
**Datei**: `src/components/admin/ShiftForm.tsx`

Wenn ein Admin eine neue Schicht erstellt:
1. Schicht wird in DB gespeichert
2. `notifyShiftAssigned()` wird aufgerufen
3. Mitarbeiter erhält In-App Benachrichtigung
4. Toast: "Schicht erstellt und Mitarbeiter benachrichtigt"

### Schicht ändern
**Datei**: `src/components/admin/ShiftForm.tsx`

Wenn ein Admin eine Schicht ändert:
1. Änderungen werden gespeichert
2. Wenn Datum/Zeit/Standort geändert: `notifyShiftChanged()`
3. Mitarbeiter erhält Benachrichtigung über Änderung
4. Toast: "Schicht aktualisiert"

### Schicht löschen
**Datei**: `src/components/admin/ShiftList.tsx`

Wenn ein Admin eine Schicht löscht:
1. Schicht-Daten werden vor Löschung abgerufen
2. Schicht wird gelöscht
3. `notifyShiftCancelled()` wird aufgerufen
4. Mitarbeiter erhält Benachrichtigung über Absage
5. Toast: "Schicht gelöscht und Mitarbeiter benachrichtigt"

## API/Edge Functions

### send-notification

**Endpunkt**: `/functions/v1/send-notification`

**Methode**: POST

**Auth**: Nur Admins

**Payload**:
```typescript
{
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  actionUrl?: string;
  metadata?: Record<string, any>;
}
```

**Funktion**:
1. Erstellt In-App Benachrichtigung in DB
2. TODO: Prüft Einstellungen für Email
3. TODO: Sendet Email falls aktiviert

## Hilfsfunktionen

**Datei**: `src/lib/notifications.ts`

Exportierte Funktionen:

```typescript
// Generisch
sendNotification(params)

// Spezifisch für Shift-Events
notifyShiftAssigned(employeeId, shiftData)
notifyShiftChanged(employeeId, shiftData, changes)
notifyShiftCancelled(employeeId, shiftData)
notifyAdmins(type, title, message, metadata)
```

## Verwendung im Code

### Benachrichtigung senden

```typescript
import { sendNotification } from '../lib/notifications';

await sendNotification({
  userId: 'user-uuid',
  type: 'SHIFT_ASSIGNED',
  title: 'Neue Schicht',
  message: 'Du wurdest für eine Schicht am 20.11.2025 eingeteilt.',
  actionUrl: '/employee-dashboard',
  metadata: { shiftId: 'shift-uuid' },
});
```

### Hook verwenden

```typescript
import { useNotifications } from '../hooks/useNotifications';

function MyComponent() {
  const { notifications, unreadCount, markAsRead } = useNotifications();

  return (
    <div>
      <p>Ungelesen: {unreadCount}</p>
      {notifications.map(n => (
        <div key={n.id}>
          <p>{n.title}</p>
          <button onClick={() => markAsRead(n.id)}>
            Als gelesen markieren
          </button>
        </div>
      ))}
    </div>
  );
}
```

## Navigation zu Benachrichtigungs-Seiten

Die Benachrichtigungs-Seiten sind über den `currentView`-State in `App.tsx` integriert:

- **Notification Center**: `onNavigate('notifications')`
- **Settings**: `onNavigate('notification-settings')`

Diese können von der Navbar oder anderen Komponenten aufgerufen werden.

## Zukünftige Erweiterungen (TODO)

### 1. Email-Benachrichtigungen

**Status**: Vorbereitet, aber nicht implementiert

**Was fehlt**:
- SMTP-Konfiguration (z.B. via Resend API oder Gmail)
- Email-Templates erstellen
- Edge Function `send-notification` erweitern:
  - Settings prüfen
  - Email-Versand bei aktivierten Einstellungen

**Implementierung mit Resend**:
```typescript
// In Edge Function
import { Resend } from 'npm:resend@2.0.0';

const resend = new Resend(Deno.env.get('RESEND_API_KEY'));

const { data, error } = await resend.emails.send({
  from: 'noreply@bodenseh.de',
  to: user.email,
  subject: notification.title,
  html: emailTemplate(notification),
});
```

### 2. Cron-Jobs für automatische Benachrichtigungen

**2.1 Shift-Reminder (24h vorher)**

**Implementierung**: Supabase Cron Extension oder externe Lösung (Vercel Cron, GitHub Actions)

```sql
-- Beispiel: Supabase pg_cron
SELECT cron.schedule(
  'shift-reminder',
  '0 10 * * *', -- Täglich um 10:00 Uhr
  $$
  -- SQL um Schichten von morgen zu finden und Benachrichtigungen zu erstellen
  INSERT INTO notifications (user_id, type, title, message, metadata)
  SELECT
    employee_id,
    'SHIFT_REMINDER',
    'Erinnerung: Schicht morgen',
    'Du hast morgen eine Schicht von ' || start_time || ' bis ' || end_time,
    json_build_object('shiftId', id)
  FROM shifts
  WHERE date = CURRENT_DATE + INTERVAL '1 day';
  $$
);
```

**2.2 Admin-Warnung bei unbesetzten Schichten**

Täglich prüfen ob Schichten in den nächsten 7 Tagen ohne Mitarbeiter sind.

### 3. Push-Benachrichtigungen (Browser)

**Status**: Nicht implementiert

**Was benötigt wird**:
- Service Worker registrieren
- Push-Subscription erstellen
- VAPID Keys generieren
- Web Push API nutzen

**Implementierung**:
1. Service Worker (`public/sw.js`)
2. Push-Subscription in DB speichern (neue Tabelle `push_subscriptions`)
3. Edge Function erweitern um Web Push zu senden
4. Settings-Page erweitern um Push-Berechtigung anzufordern

### 4. Benachrichtigungs-Statistiken (Admin)

Admin-Dashboard erweitern:
- Anzahl versendeter Benachrichtigungen
- Öffnungsrate
- Reaktionszeit

## Sicherheit

### RLS (Row Level Security)

✅ **Aktiv für alle Tabellen**

- User sehen nur eigene Benachrichtigungen
- User können nur eigene Einstellungen ändern
- Admins können Benachrichtigungen für alle erstellen
- Service Role hat vollen Zugriff (für automatische Systeme)

### Validierung

- ✅ JWT-Token wird in Edge Function geprüft
- ✅ Admin-Rolle wird vor Benachrichtigungs-Erstellung geprüft
- ✅ User-ID wird aus JWT extrahiert, nicht vom Client gesendet

## Testing-Checkliste

### Manuell zu testen:

- [ ] Neue Schicht erstellen → Mitarbeiter erhält Benachrichtigung
- [ ] Badge in Navbar zeigt korrekte Anzahl
- [ ] Dropdown zeigt letzte 5 Benachrichtigungen
- [ ] Benachrichtigung als gelesen markieren
- [ ] Alle als gelesen markieren
- [ ] Benachrichtigung löschen
- [ ] Filter "Alle" / "Ungelesen" funktioniert
- [ ] Schicht ändern → Mitarbeiter erhält Benachrichtigung
- [ ] Schicht löschen → Mitarbeiter erhält Benachrichtigung
- [ ] Einstellungen ändern und speichern
- [ ] Realtime-Updates (2 Browser öffnen)

## Bekannte Einschränkungen

1. **Email-Versand**: Noch nicht implementiert (Settings vorhanden, aber keine Aktion)
2. **Push-Notifications**: Nicht implementiert
3. **Cron-Jobs**: Nicht implementiert (Reminder 24h vorher fehlt)
4. **Mobile Navigation**: Notification-Seiten sollten in mobile Navbar integriert werden

## Performance

### Realtime-Optimierung

- Realtime-Subscription nur für eigene User-ID
- Polling als Fallback alle 30 Sekunden
- Limit auf 50 Benachrichtigungen im Hook

### DB-Indizes

Erstellt für optimale Performance:
- `idx_notifications_user_id` auf `user_id`
- `idx_notifications_read` auf `(user_id, read)`
- `idx_notifications_created_at` auf `created_at DESC`

## Fazit

Das Benachrichtigungssystem ist vollständig in die App integriert und funktionsfähig:

✅ **Implementiert**:
- In-App Benachrichtigungen mit Realtime
- Bell-Icon mit Badge
- Notification Center
- Settings-Page
- Integration in Shift-Workflow
- Edge Function für Benachrichtigungsversand

🚧 **Vorbereitet für Zukunft**:
- Email-Benachrichtigungen (Settings vorhanden)
- Push-Benachrichtigungen (UI-Hinweis vorhanden)
- Cron-Jobs (DB-Struktur bereit)

Das System ist produktionsbereit für die Kernanforderungen und kann schrittweise um Email und Push erweitert werden.
