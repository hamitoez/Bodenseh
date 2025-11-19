import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface NotificationPayload {
  userId: string;
  type: string;
  title: string;
  message: string;
  actionUrl?: string;
  metadata?: Record<string, any>;
}

// ============================================
// EMAIL TEMPLATES (Inline)
// ============================================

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

function shiftAssignedTemplate(employee: any, shift: any): string {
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

function shiftChangedTemplate(employee: any, shift: any, changes: string): string {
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

function shiftCancelledTemplate(employee: any, shift: any): string {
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

// ============================================
// EMAIL SENDING LOGIC
// ============================================

async function sendEmailIfEnabled(
  supabaseClient: any,
  payload: NotificationPayload
): Promise<void> {
  try {
    // Lade Benachrichtigungseinstellungen des Users
    const { data: settings } = await supabaseClient
      .from("notification_settings")
      .select("*")
      .eq("user_id", payload.userId)
      .maybeSingle();

    // Wenn keine Einstellungen oder Email deaktiviert, abbrechen
    if (!settings || !settings.email_enabled) {
      console.log("Email notifications disabled for user", payload.userId);
      return;
    }

    // Prüfe ob dieser Benachrichtigungstyp per Email gesendet werden soll
    const shouldSendEmail =
      (payload.type === "SHIFT_ASSIGNED" && settings.email_shift_assigned) ||
      (payload.type === "SHIFT_CHANGED" && settings.email_shift_changed) ||
      (payload.type === "SHIFT_REMINDER" && settings.email_shift_reminder) ||
      payload.type === "SHIFT_CANCELLED"; // Immer bei Absage

    if (!shouldSendEmail) {
      console.log(`Email not enabled for notification type: ${payload.type}`);
      return;
    }

    // Lade User-Daten (Email und Name)
    const { data: profile } = await supabaseClient
      .from("profiles")
      .select("email, first_name, last_name")
      .eq("id", payload.userId)
      .single();

    if (!profile || !profile.email) {
      console.error("User profile or email not found");
      return;
    }

    // Erstelle Email-HTML basierend auf Benachrichtigungstyp
    let emailHtml = "";
    let subject = payload.title;

    const employeeData = {
      firstName: profile.first_name,
      lastName: profile.last_name,
    };

    // Extrahiere Schichtdaten aus metadata falls vorhanden
    const shiftData = payload.metadata?.shiftData || {
      date: payload.metadata?.date || new Date().toISOString(),
      startTime: payload.metadata?.startTime || "",
      endTime: payload.metadata?.endTime || "",
      locationName: payload.metadata?.locationName || "",
      locationAddress: payload.metadata?.locationAddress || "",
      notes: payload.metadata?.notes || "",
    };

    switch (payload.type) {
      case "SHIFT_ASSIGNED":
        emailHtml = shiftAssignedTemplate(employeeData, shiftData);
        subject = "📅 Neue Schicht zugewiesen";
        break;
      case "SHIFT_CHANGED":
        emailHtml = shiftChangedTemplate(
          employeeData,
          shiftData,
          payload.metadata?.changes || "Details wurden geändert"
        );
        subject = "🔄 Schicht geändert";
        break;
      case "SHIFT_CANCELLED":
        emailHtml = shiftCancelledTemplate(employeeData, shiftData);
        subject = "❌ Schicht abgesagt";
        break;
      default:
        // Für andere Typen: Einfache Email
        emailHtml = `
          <!DOCTYPE html>
          <html>
          <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
            <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
              <h2 style="color: #8b5cf6;">${payload.title}</h2>
              <p>${payload.message}</p>
              <p style="color: #6b7280; font-size: 14px; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
                Diese E-Mail wurde automatisch von der Bodenseh Schichtverwaltung gesendet.
              </p>
            </div>
          </body>
          </html>
        `;
    }

    // Sende Email via Resend API direkt
    const resendApiKey = Deno.env.get("RESEND_API_KEY");

    if (!resendApiKey) {
      console.error("RESEND_API_KEY not configured");
      return;
    }

    const emailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Bodenseh Schichtverwaltung <noreply@resend.dev>",
        to: profile.email,
        subject: subject,
        html: emailHtml,
      }),
    });

    if (!emailResponse.ok) {
      const error = await emailResponse.json();
      console.error("Failed to send email via Resend:", error);
    } else {
      const result = await emailResponse.json();
      console.log(`Email sent successfully to ${profile.email}:`, result);
    }
  } catch (error) {
    console.error("Error in sendEmailIfEnabled:", error);
    // Fehler nicht werfen, damit die Benachrichtigung trotzdem gespeichert wird
  }
}

// ============================================
// MAIN HANDLER
// ============================================

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const authHeader = req.headers.get("Authorization")!;

    const supabaseClient = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const userClient = createClient(
      supabaseUrl,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      {
        global: { headers: { Authorization: authHeader } },
      }
    );

    const { data: { user: requestingUser }, error: authError } = await userClient.auth.getUser();

    if (authError || !requestingUser) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const { data: profile } = await supabaseClient
      .from("profiles")
      .select("role")
      .eq("id", requestingUser.id)
      .maybeSingle();

    if (!profile || profile.role !== "ADMIN") {
      return new Response(
        JSON.stringify({ error: "Nur Administratoren können Benachrichtigungen senden" }),
        {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const payload: NotificationPayload = await req.json();

    // Erstelle In-App Benachrichtigung
    const { error: insertError } = await supabaseClient
      .from("notifications")
      .insert({
        user_id: payload.userId,
        type: payload.type,
        title: payload.title,
        message: payload.message,
        action_url: payload.actionUrl,
        metadata: payload.metadata || {},
      });

    if (insertError) throw insertError;

    // Email-Versand wenn aktiviert
    await sendEmailIfEnabled(supabaseClient, payload);

    return new Response(
      JSON.stringify({
        success: true,
        message: "Benachrichtigung erfolgreich gesendet",
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error: any) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || "Ein Fehler ist aufgetreten",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
