# Debug: Mitarbeiter hinzufügen

## Problem
Mitarbeiter können nicht hinzugefügt werden.

## Was wurde bereits gefixt

### 1. RLS Policies ✅
- Alle Policies checken jetzt `profiles.role = 'ADMIN'`
- Migration `fix_admin_permissions` wurde angewendet

### 2. Edge Function ✅
- `manage-user` Edge Function wurde aktualisiert
- Bessere Validierung (Passwort min. 6 Zeichen)
- Bessere Error Messages
- Cleanup bei Fehlern (User wird gelöscht wenn Profile-Insert fehlschlägt)

### 3. Frontend ✅
- Console.log für Debugging hinzugefügt
- UserForm zeigt alle Errors an

## Debugging Schritte

### 1. Browser Console öffnen
Öffnen Sie die Browser Developer Tools (F12) und gehen Sie zur Console.

### 2. Formular ausfüllen
- E-Mail: test@example.com
- Passwort: MINDESTENS 6 ZEICHEN!
- Vorname: Test
- Nachname: User
- Rolle: Mitarbeiter

### 3. Console Log prüfen
Nach dem Klick auf "Speichern" sollten Sie folgendes sehen:

```javascript
Sending request: {
  action: "create",
  email: "test@example.com",
  firstName: "Test",
  lastName: "User",
  role: "EMPLOYEE"
}

Response: {
  status: 200, // oder 500 bei Fehler
  result: {
    success: true,
    message: "Benutzer erfolgreich erstellt"
  }
}
```

### 4. Mögliche Fehler

#### Error: "Unauthorized" (401)
- Sie sind nicht als Admin eingeloggt
- Lösung: Mit Admin-Account einloggen

#### Error: "Nur Administratoren können Benutzer verwalten" (403)
- Ihr Account hat keine ADMIN-Rolle
- Lösung: Überprüfen Sie in der Datenbank: `SELECT role FROM profiles WHERE id = auth.uid()`

#### Error: "User already registered"
- E-Mail existiert bereits
- Lösung: Andere E-Mail verwenden

#### Error: "Passwort muss mindestens 6 Zeichen lang sein"
- Passwort zu kurz
- Lösung: Längeres Passwort verwenden

#### Error: "new row violates row-level security policy"
- RLS Policy blockiert Insert
- Lösung: Migration `fix_admin_permissions` manuell prüfen

## Quick Test

Öffnen Sie die Browser Console und führen Sie aus:

```javascript
// Check if you're admin
const { data: { session } } = await supabase.auth.getSession();
const { data: profile } = await supabase
  .from('profiles')
  .select('role')
  .eq('id', session.user.id)
  .single();

console.log('Your role:', profile.role); // Should be "ADMIN"

// Test Edge Function directly
const response = await fetch(
  `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/manage-user`,
  {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${session.access_token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      action: 'create',
      email: 'test@example.com',
      password: 'testpassword123',
      firstName: 'Test',
      lastName: 'User',
      role: 'EMPLOYEE',
    }),
  }
);

const result = await response.json();
console.log('Result:', result);
```

## Support

Wenn das Problem weiterhin besteht, senden Sie bitte:
1. Screenshot der Browser Console
2. Die Fehlermeldung aus dem Toast
3. Den kompletten Console Log
