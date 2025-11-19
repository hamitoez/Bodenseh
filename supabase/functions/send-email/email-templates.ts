// Email-Vorlagen für verschiedene Benachrichtigungstypen

interface ShiftData {
  date: string;
  startTime: string;
  endTime: string;
  locationName: string;
  locationAddress?: string;
  notes?: string;
}

interface EmployeeData {
  firstName: string;
  lastName: string;
}

const baseStyle = `
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  line-height: 1.6;
  color: #333;
`;

const containerStyle = `
  max-width: 600px;
  margin: 0 auto;
  padding: 20px;
  background-color: #f9fafb;
`;

const cardStyle = `
  background: white;
  border-radius: 8px;
  padding: 30px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
`;

const headerStyle = `
  color: #8b5cf6;
  font-size: 24px;
  font-weight: 600;
  margin-bottom: 20px;
`;

const buttonStyle = `
  display: inline-block;
  background-color: #8b5cf6;
  color: white;
  padding: 12px 24px;
  border-radius: 6px;
  text-decoration: none;
  font-weight: 500;
  margin-top: 20px;
`;

const infoBoxStyle = `
  background-color: #f3f4f6;
  border-left: 4px solid #8b5cf6;
  padding: 15px;
  margin: 20px 0;
  border-radius: 4px;
`;

const footerStyle = `
  text-align: center;
  color: #6b7280;
  font-size: 14px;
  margin-top: 30px;
  padding-top: 20px;
  border-top: 1px solid #e5e7eb;
`;

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('de-DE', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function shiftAssignedTemplate(employee: EmployeeData, shift: ShiftData): string {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="${baseStyle}">
      <div style="${containerStyle}">
        <div style="${cardStyle}">
          <h1 style="${headerStyle}">📅 Neue Schicht zugewiesen</h1>

          <p>Hallo ${employee.firstName} ${employee.lastName},</p>

          <p>Du wurdest für eine neue Schicht eingeteilt:</p>

          <div style="${infoBoxStyle}">
            <strong>📍 Standort:</strong> ${shift.locationName}<br>
            ${shift.locationAddress ? `<small>${shift.locationAddress}</small><br>` : ''}
            <br>
            <strong>📆 Datum:</strong> ${formatDate(shift.date)}<br>
            <strong>⏰ Zeit:</strong> ${shift.startTime} - ${shift.endTime}
            ${shift.notes ? `<br><br><strong>📝 Notizen:</strong> ${shift.notes}` : ''}
          </div>

          <p>Bitte stelle sicher, dass du pünktlich am Standort bist.</p>

          <a href="${Deno.env.get('APP_URL') || 'http://localhost:5173'}/employee-dashboard" style="${buttonStyle}">
            Schichten anzeigen
          </a>

          <div style="${footerStyle}">
            <p>Diese E-Mail wurde automatisch von der Bodenseh Schichtverwaltung gesendet.</p>
            <p>Bei Fragen wende dich bitte an deinen Administrator.</p>
          </div>
        </div>
      </div>
    </body>
    </html>
  `;
}

export function shiftChangedTemplate(
  employee: EmployeeData,
  shift: ShiftData,
  changes: string
): string {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="${baseStyle}">
      <div style="${containerStyle}">
        <div style="${cardStyle}">
          <h1 style="${headerStyle}">🔄 Schicht geändert</h1>

          <p>Hallo ${employee.firstName} ${employee.lastName},</p>

          <p>Eine deiner Schichten wurde geändert:</p>

          <div style="${infoBoxStyle}">
            <strong>📍 Standort:</strong> ${shift.locationName}<br>
            ${shift.locationAddress ? `<small>${shift.locationAddress}</small><br>` : ''}
            <br>
            <strong>📆 Datum:</strong> ${formatDate(shift.date)}<br>
            <strong>⏰ Zeit:</strong> ${shift.startTime} - ${shift.endTime}
            ${shift.notes ? `<br><br><strong>📝 Notizen:</strong> ${shift.notes}` : ''}
          </div>

          <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 4px;">
            <strong>⚠️ Änderungen:</strong><br>
            ${changes}
          </div>

          <p>Bitte beachte die Änderungen und plane entsprechend.</p>

          <a href="${Deno.env.get('APP_URL') || 'http://localhost:5173'}/employee-dashboard" style="${buttonStyle}">
            Schichten anzeigen
          </a>

          <div style="${footerStyle}">
            <p>Diese E-Mail wurde automatisch von der Bodenseh Schichtverwaltung gesendet.</p>
            <p>Bei Fragen wende dich bitte an deinen Administrator.</p>
          </div>
        </div>
      </div>
    </body>
    </html>
  `;
}

export function shiftCancelledTemplate(
  employee: EmployeeData,
  shift: ShiftData
): string {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="${baseStyle}">
      <div style="${containerStyle}">
        <div style="${cardStyle}">
          <h1 style="${headerStyle}">❌ Schicht abgesagt</h1>

          <p>Hallo ${employee.firstName} ${employee.lastName},</p>

          <p>Die folgende Schicht wurde abgesagt:</p>

          <div style="background-color: #fee2e2; border-left: 4px solid #ef4444; padding: 15px; margin: 20px 0; border-radius: 4px;">
            <strong>📍 Standort:</strong> ${shift.locationName}<br>
            <strong>📆 Datum:</strong> ${formatDate(shift.date)}<br>
            <strong>⏰ Zeit:</strong> ${shift.startTime} - ${shift.endTime}
          </div>

          <p>Du musst an diesem Tag nicht zur Arbeit erscheinen.</p>

          <a href="${Deno.env.get('APP_URL') || 'http://localhost:5173'}/employee-dashboard" style="${buttonStyle}">
            Schichten anzeigen
          </a>

          <div style="${footerStyle}">
            <p>Diese E-Mail wurde automatisch von der Bodenseh Schichtverwaltung gesendet.</p>
            <p>Bei Fragen wende dich bitte an deinen Administrator.</p>
          </div>
        </div>
      </div>
    </body>
    </html>
  `;
}

export function shiftReminderTemplate(
  employee: EmployeeData,
  shift: ShiftData
): string {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="${baseStyle}">
      <div style="${containerStyle}">
        <div style="${cardStyle}">
          <h1 style="${headerStyle}">⏰ Erinnerung: Schicht morgen</h1>

          <p>Hallo ${employee.firstName} ${employee.lastName},</p>

          <p>Dies ist eine Erinnerung, dass du morgen eine Schicht hast:</p>

          <div style="${infoBoxStyle}">
            <strong>📍 Standort:</strong> ${shift.locationName}<br>
            ${shift.locationAddress ? `<small>${shift.locationAddress}</small><br>` : ''}
            <br>
            <strong>📆 Datum:</strong> ${formatDate(shift.date)}<br>
            <strong>⏰ Zeit:</strong> ${shift.startTime} - ${shift.endTime}
            ${shift.notes ? `<br><br><strong>📝 Notizen:</strong> ${shift.notes}` : ''}
          </div>

          <p>Vergiss nicht, pünktlich zu sein!</p>

          ${shift.locationAddress ? `
            <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(shift.locationAddress)}" style="${buttonStyle}">
              📍 Route planen
            </a>
          ` : ''}

          <div style="${footerStyle}">
            <p>Diese E-Mail wurde automatisch von der Bodenseh Schichtverwaltung gesendet.</p>
            <p>Bei Fragen wende dich bitte an deinen Administrator.</p>
          </div>
        </div>
      </div>
    </body>
    </html>
  `;
}
