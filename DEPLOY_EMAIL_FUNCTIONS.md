# Email Functions Deployment Anleitung

## 🎯 Schnell-Anleitung

Du hast 3 Möglichkeiten, die Email-Functions zu deployen:

---

## ✅ Methode 1: Über Supabase Dashboard (Am einfachsten!)

### Schritt 1: Secrets setzen

1. Gehe zu deinem Supabase Dashboard: https://supabase.com/dashboard/project/bxiycfvwqgefuxluuipw
2. Navigiere zu **Edge Functions** → **Manage secrets**
3. Füge folgendes Secret hinzu:
   - **Name:** `RESEND_API_KEY`
   - **Value:** `re_gQHCX1rg_NJJcGyjuUs6fuijbXY1USbAG`
4. Klicke auf **Save**

### Schritt 2: send-email Function erstellen

1. Gehe zu **Edge Functions** → **Create new function**
2. Name: `send-email`
3. Kopiere den Code aus: `supabase/functions/send-email/index.ts`
4. Klicke auf **Deploy function**

### Schritt 3: send-notification Function aktualisieren

1. Gehe zu **Edge Functions** → Finde `send-notification`
2. Öffne die Function
3. Ersetze den Code mit dem aktualisierten Code aus: `supabase/functions/send-notification/index.ts`
4. **WICHTIG:** Erstelle eine neue Datei im Editor:
   - Klicke auf **Add file**
   - Name: `email-templates.ts`
   - Pfad: `../send-email/email-templates.ts`
   - Kopiere den Inhalt aus: `supabase/functions/send-email/email-templates.ts`
5. Klicke auf **Deploy function**

---

## 🚀 Methode 2: Mit Supabase CLI (Automatisiert)

### Voraussetzungen

Du brauchst einen **Supabase Access Token**.

#### Access Token erstellen:

1. Gehe zu: https://supabase.com/dashboard/account/tokens
2. Klicke auf **Generate new token**
3. Name: `CLI Token` (oder beliebig)
4. Kopiere den Token (wird nur einmal angezeigt!)

### Deployment mit CLI

```bash
# 1. Setze den Access Token als Environment Variable
set SUPABASE_ACCESS_TOKEN=dein_access_token_hier

# 2. Link das Projekt
npx supabase link --project-ref bxiycfvwqgefuxluuipw

# 3. Setze Secrets
npx supabase secrets set RESEND_API_KEY=re_gQHCX1rg_NJJcGyjuUs6fuijbXY1USbAG

# 4. Deploy Functions
npx supabase functions deploy send-email
npx supabase functions deploy send-notification
```

---

## 🔧 Methode 3: Manuelles Upload (Falls CLI nicht funktioniert)

### Schritt 1: Functions als ZIP vorbereiten

Ich habe die Struktur bereits erstellt. Du findest sie hier:
```
supabase/functions/send-email/
├── index.ts
└── email-templates.ts

supabase/functions/send-notification/
└── index.ts
```

### Schritt 2: Über Supabase Dashboard hochladen

1. Gehe zu **Edge Functions**
2. Wähle die Function aus
3. Kopiere den Code manuell rein
4. Deploy

---

## ✅ Nach dem Deployment: Testen

### Test 1: send-email Function testen

1. Gehe zu **Edge Functions** → **send-email**
2. Klicke auf **Invoke function**
3. Body:
```json
{
  "to": "deine-email@example.com",
  "subject": "Test Email",
  "html": "<h1>Hallo!</h1><p>Test von Bodenseh Schichtverwaltung</p>"
}
```
4. Klicke auf **Run**
5. Prüfe dein Email-Postfach!

### Test 2: Komplette Integration testen

1. Öffne deine App: http://localhost:5173
2. Logge dich als Admin ein
3. Erstelle eine neue Schicht für einen Mitarbeiter
4. Der Mitarbeiter sollte eine Email erhalten! 🎉

---

## 🐛 Troubleshooting

### "Missing Resend API Key" Fehler

**Problem:** Secret wurde nicht korrekt gesetzt

**Lösung:**
1. Gehe zu **Edge Functions** → **Manage secrets**
2. Prüfe ob `RESEND_API_KEY` existiert
3. Falls nicht: Hinzufügen und Functions neu deployen

### "Function not found" Fehler

**Problem:** Function wurde nicht deployed

**Lösung:**
1. Prüfe ob die Function in der Edge Functions Liste erscheint
2. Falls nicht: Nochmal deployen

### Emails werden nicht gesendet

**Problem:** Verschiedene Ursachen

**Lösungen:**
1. **Prüfe Function Logs:**
   - Gehe zu **Edge Functions** → **send-email** → **Logs**
   - Suche nach Fehlermeldungen

2. **Prüfe Resend Dashboard:**
   - Gehe zu: https://resend.com/logs
   - Prüfe ob API Requests ankommen

3. **Prüfe User Settings:**
   - Stelle sicher, dass der Mitarbeiter Email-Benachrichtigungen aktiviert hat
   - App → Notifications → Settings → Email aktivieren

---

## 📊 Status prüfen

Nach dem Deployment solltest du folgendes sehen:

### In Supabase Dashboard:

✅ **Secrets:**
- `RESEND_API_KEY` = `re_gQHC...` ✓
- `SUPABASE_URL` = `https://bxiycfvwqgefuxluuipw.supabase.co` ✓
- `SUPABASE_SERVICE_ROLE_KEY` = (automatisch) ✓

✅ **Edge Functions:**
- `send-email` - Deployed ✓
- `send-notification` - Deployed ✓
- `manage-user` - Deployed ✓

### In Resend Dashboard:

✅ **API Logs:**
- Requests erscheinen wenn Emails gesendet werden
- Status: 200 OK

---

## 🎉 Fertig!

Nach erfolgreichem Deployment:

1. **Teste die Email-Funktion** (siehe oben)
2. **Aktiviere Email-Benachrichtigungen** in den User Settings
3. **Erstelle eine Test-Schicht** und prüfe ob Email ankommt

Bei Problemen:
- Prüfe die Function Logs in Supabase
- Prüfe die Resend Logs
- Kontaktiere mich für weitere Hilfe

---

**Dein Resend API Key:** `re_gQHCX1rg_NJJcGyjuUs6fuijbXY1USbAG`
**Dein Supabase URL:** `https://bxiycfvwqgefuxluuipw.supabase.co`
**Dein Projekt Ref:** `bxiycfvwqgefuxluuipw`

Viel Erfolg! 🚀
