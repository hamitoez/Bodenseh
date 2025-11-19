import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";
import {
  shiftAssignedTemplate,
  shiftChangedTemplate,
  shiftCancelledTemplate,
  shiftReminderTemplate,
} from "../send-email/email-templates.ts";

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
      case "SHIFT_REMINDER":
        emailHtml = shiftReminderTemplate(employeeData, shiftData);
        subject = "⏰ Erinnerung: Schicht morgen";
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

    // Sende Email via send-email Function
    const emailUrl = `${Deno.env.get("SUPABASE_URL")}/functions/v1/send-email`;

    const emailResponse = await fetch(emailUrl, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        to: profile.email,
        subject: subject,
        html: emailHtml,
      }),
    });

    if (!emailResponse.ok) {
      const error = await emailResponse.json();
      console.error("Failed to send email:", error);
    } else {
      console.log(`Email sent successfully to ${profile.email}`);
    }
  } catch (error) {
    console.error("Error in sendEmailIfEnabled:", error);
    // Fehler nicht werfen, damit die Benachrichtigung trotzdem gespeichert wird
  }
}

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
        JSON.stringify({ error: "Nur Administratoren k\u00f6nnen Benachrichtigungen senden" }),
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