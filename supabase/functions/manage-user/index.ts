import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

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
        JSON.stringify({ error: "Nur Administratoren können Benutzer verwalten" }),
        {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const body = await req.json();
    const { userId, email, password, firstName, lastName, role, action } = body;

    if (action === "delete" && userId) {
      const { error: deleteError } = await supabaseClient.auth.admin.deleteUser(userId);

      if (deleteError) throw deleteError;

      return new Response(
        JSON.stringify({
          success: true,
          message: "Benutzer erfolgreich gelöscht",
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    } else if (action === "update" && userId) {
      const { error: profileError } = await supabaseClient
        .from("profiles")
        .update({
          email,
          first_name: firstName,
          last_name: lastName,
          role,
        })
        .eq("id", userId);

      if (profileError) throw profileError;

      const { error: userUpdateError } = await supabaseClient.auth.admin.updateUserById(
        userId,
        {
          app_metadata: { role },
        }
      );

      if (userUpdateError) throw userUpdateError;

      return new Response(
        JSON.stringify({
          success: true,
          message: "Benutzer erfolgreich aktualisiert",
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    } else {
      if (!email || !password || !firstName || !lastName || !role) {
        throw new Error("Alle Felder sind erforderlich");
      }

      if (password.length < 6) {
        throw new Error("Passwort muss mindestens 6 Zeichen lang sein");
      }

      const { data: authData, error: authError } = await supabaseClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          first_name: firstName,
          last_name: lastName,
        },
        app_metadata: {
          role,
        },
      });

      if (authError) {
        console.error("Auth error:", authError);
        throw new Error(authError.message || "Fehler beim Erstellen des Benutzer-Accounts");
      }
      if (!authData.user) throw new Error("Benutzer konnte nicht erstellt werden");

      // Profile wird automatisch durch Trigger erstellt (handle_new_user)
      // Warte kurz damit der Trigger läuft
      await new Promise(resolve => setTimeout(resolve, 500));

      // Verifiziere dass Profile erstellt wurde
      const { data: profile, error: profileError } = await supabaseClient
        .from("profiles")
        .select("*")
        .eq("id", authData.user.id)
        .single();

      if (profileError || !profile) {
        console.error("Profile verification error:", profileError);
        await supabaseClient.auth.admin.deleteUser(authData.user.id);
        throw new Error("Profil wurde nicht automatisch erstellt");
      }

      return new Response(
        JSON.stringify({
          success: true,
          message: "Benutzer erfolgreich erstellt",
          user: {
            id: authData.user.id,
            email,
            firstName,
            lastName,
            role,
          },
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }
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