# Email Notifications Setup Guide

## Übersicht

Dieses Dokument beschreibt, wie du Email-Benachrichtigungen für die Bodenseh Schichtverwaltung einrichtest.

## Voraussetzungen

- Supabase Projekt ist eingerichtet
- Zugriff auf Supabase Dashboard
- Resend Account (kostenlos verfügbar)

---

## Schritt 1: Resend Account erstellen

### 1.1 Registrierung

1. Gehe zu [resend.com](https://resend.com)
2. Klicke auf "Sign Up" und erstelle einen Account
3. Bestätige deine Email-Adresse

### 1.2 API Key generieren

1. Navigiere zu [API Keys](https://resend.com/api-keys) im Resend Dashboard
2. Klicke auf "Create API Key"
3. Gib einen Namen ein (z.B. "Bodenseh Production")
4. Wähle die Berechtigung "Sending access"
5. Kopiere den generierten API Key (wird nur einmal angezeigt!)

**Beispiel API Key:**
```
re_123456789_AbCdEfGhIjKlMnOpQrStUvWx
```

---

## Schritt 2: Domain verifizieren (Optional, aber empfohlen)

### Warum Domain-Verifizierung?

- Ohne verifizierte Domain kannst du **100 Emails pro Tag** senden
- Mit verifizierter Domain: **Unbegrenzte Emails**
- Bessere Zustellbarkeit und weniger Spam-Markierungen

### 2.1 Domain hinzufügen

1. Gehe zu [Domains](https://resend.com/domains) im Resend Dashboard
2. Klicke auf "Add Domain"
3. Gib deine Domain ein (z.B. `bodenseh.de`)
4. Folge den Anweisungen zum Hinzufügen der DNS-Einträge:
   - **SPF Record** (TXT)
   - **DKIM Record** (TXT)
   - **DMARC Record** (TXT) - Optional

### 2.2 DNS-Einträge bei deinem Provider hinzufügen

**Beispiel für Cloudflare/Namecheap/etc.:**

| Typ | Name | Wert |
|-----|------|------|
| TXT | @ | `v=spf1 include:resend.com ~all` |
| TXT | resend._domainkey | `[Von Resend bereitgestellt]` |

**Wichtig:** Die Verifizierung kann bis zu 24 Stunden dauern.

### 2.3 Absender-Email konfigurieren

Sobald die Domain verifiziert ist, aktualisiere die Absenderadresse in der Edge Function:

**Datei:** `supabase/functions/send-email/index.ts`

```typescript
from: "Bodenseh Schichtverwaltung <noreply@bodenseh.de>", // ← Deine Domain
```

---

## Schritt 3: Supabase Edge Functions deployen

### 3.1 Supabase CLI installieren (falls nicht vorhanden)

```bash
npm install -g supabase
```

### 3.2 Supabase Login

```bash
supabase login
```

### 3.3 Projekt verknüpfen

```bash
supabase link --project-ref [DEIN_PROJECT_REF]
```

**Project Ref findest du:**
- In deiner Supabase Dashboard URL: `https://supabase.com/dashboard/project/[HIER]`
- Oder unter Project Settings → General → Reference ID

### 3.4 Environment Variablen setzen

#### RESEND_API_KEY setzen

```bash
supabase secrets set RESEND_API_KEY=re_123456789_AbCdEfGhIjKlMnOpQrStUvWx
```

**Wichtig:** Ersetze den Wert mit deinem echten Resend API Key!

#### APP_URL setzen (Optional)

```bash
supabase secrets set APP_URL=https://deine-app-domain.com
```

Falls du noch keine Domain hast, kannst du dies vorerst weglassen. Die App verwendet dann `http://localhost:5173` als Fallback.

### 3.5 Edge Functions deployen

```bash
# Beide Functions deployen
supabase functions deploy send-email
supabase functions deploy send-notification
```

**Erwartete Ausgabe:**
```
Deploying send-email...
✓ Deployed send-email

Deploying send-notification...
✓ Deployed send-notification
```

---

## Schritt 4: Testen

### 4.1 Test-Email senden

Du kannst die Email-Funktion direkt testen:

1. Gehe zu deiner Supabase Dashboard
2. Navigiere zu **Edge Functions**
3. Wähle **send-email**
4. Klicke auf "Test Function"
5. Füge folgenden Test-Body ein:

```json
{
  "to": "deine-email@example.com",
  "subject": "Test Email",
  "html": "<h1>Hallo!</h1><p>Dies ist eine Test-Email.</p>"
}
```

### 4.2 Schicht-Benachrichtigung testen

**In deiner App:**

1. Logge dich als Admin ein
2. Gehe zu "Schichten"
3. Erstelle eine neue Schicht für einen Mitarbeiter
4. Stelle sicher, dass der Mitarbeiter:
   - Eine gültige Email-Adresse hat
   - Email-Benachrichtigungen aktiviert hat (siehe Notification Settings)

5. Prüfe das Email-Postfach des Mitarbeiters

---

## Schritt 5: Email-Einstellungen für Benutzer

### Für Mitarbeiter:

1. Logge dich als Mitarbeiter ein
2. Klicke auf das Glocken-Icon in der Navbar
3. Wähle "Einstellungen" (Zahnrad-Icon)
4. Aktiviere:
   - ✅ **Email-Benachrichtigungen aktivieren**
   - ✅ **Neue Schicht zugewiesen**
   - ✅ **Erinnerung 24h vorher** (derzeit noch nicht implementiert)
   - ✅ **Schicht geändert**

5. Klicke auf "Speichern"

---

## Troubleshooting

### Problem: Emails werden nicht gesendet

**Lösung 1: Secrets überprüfen**
```bash
# Liste alle Secrets
supabase secrets list

# Sollte enthalten:
# - RESEND_API_KEY
# - SUPABASE_URL (automatisch)
# - SUPABASE_SERVICE_ROLE_KEY (automatisch)
```

**Lösung 2: Function Logs prüfen**
```bash
supabase functions logs send-email
supabase functions logs send-notification
```

**Lösung 3: Resend Dashboard prüfen**
- Gehe zu [Resend Logs](https://resend.com/logs)
- Prüfe ob Emails gesendet wurden
- Prüfe Fehler-Meldungen

### Problem: Emails landen im Spam

**Lösungen:**
- ✅ Domain verifizieren (siehe Schritt 2)
- ✅ SPF, DKIM, DMARC Records korrekt setzen
- ✅ Seriöse Absenderadresse verwenden (z.B. `noreply@deine-domain.de`)
- ❌ Keine Spam-Wörter im Betreff verwenden

### Problem: "Missing Resend API Key" Fehler

**Lösung:**
```bash
# Secret neu setzen
supabase secrets set RESEND_API_KEY=dein_api_key

# Function neu deployen
supabase functions deploy send-email
```

---

## Email Templates anpassen

### Vorlagen bearbeiten

**Datei:** `supabase/functions/send-email/email-templates.ts`

Du kannst die HTML-Templates nach Belieben anpassen:

```typescript
// Beispiel: Farbe ändern
const headerStyle = `
  color: #8b5cf6; // ← Deine Farbe
  font-size: 24px;
  ...
`;
```

**Nach Änderungen:**
```bash
supabase functions deploy send-notification
```

---

## Kosten

### Resend Preise (Stand: 2024)

| Plan | Preis | Emails/Monat | Hinweis |
|------|-------|--------------|---------|
| **Free** | $0 | 3,000 | Perfekt für Start |
| **Pro** | $20 | 50,000 | Für wachsende Teams |
| **Enterprise** | Custom | Unlimited | Für große Unternehmen |

**Für Bodenseh:**
- Bei 10 Mitarbeitern und durchschnittlich 5 Benachrichtigungen pro Woche:
  - ~200 Emails/Monat = **Kostenlos** ✅

---

## Erweiterte Features (Zukünftig)

### 24h Shift Reminder

Um automatische Erinnerungen 24h vor einer Schicht zu senden, benötigst du:

1. **Supabase Cron Extension** oder
2. **Externes Cron System** (z.B. GitHub Actions, Vercel Cron)

**Beispiel mit Supabase Cron:**
```sql
SELECT cron.schedule(
  'shift-reminder',
  '0 10 * * *', -- Täglich um 10:00 Uhr
  $$
  -- SQL um Schichten von morgen zu finden und Benachrichtigungen zu erstellen
  $$
);
```

---

## Sicherheit

### Best Practices

✅ **Machen:**
- API Keys sicher in Supabase Secrets speichern (nie in Code committen!)
- Domain-Verifizierung aktivieren
- Email-Rate-Limiting implementieren (Resend hat automatisches Limit)

❌ **Nicht machen:**
- API Keys in .env Files committen
- Unverifizierte Domains für Production nutzen
- Zu viele Emails auf einmal senden (Spam-Gefahr)

---

## Support

### Resend Support
- **Docs:** [resend.com/docs](https://resend.com/docs)
- **Support:** [resend.com/support](https://resend.com/support)

### Supabase Support
- **Docs:** [supabase.com/docs/guides/functions](https://supabase.com/docs/guides/functions)
- **Community:** [supabase.com/discord](https://supabase.com/discord)

---

## Zusammenfassung

Nach Abschluss dieser Anleitung hast du:

✅ Resend Account mit API Key
✅ Edge Functions deployed
✅ Email-Benachrichtigungen funktionieren
✅ Benutzer können Email-Einstellungen verwalten
✅ Professionelle HTML-Emails für alle Notification-Typen

**Nächste Schritte:**
1. Domain verifizieren für unbegrenzte Emails
2. 24h Reminder System implementieren (Cron Jobs)
3. Push-Benachrichtigungen hinzufügen

---

**Version:** 1.0
**Datum:** 19.11.2025
**Autor:** Claude Code
