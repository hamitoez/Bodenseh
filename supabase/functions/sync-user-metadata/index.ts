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

    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // Get all profiles
    const { data: profiles, error: profilesError } = await supabase
      .from("profiles")
      .select("id, email, role");

    if (profilesError) throw profilesError;

    console.log(`Found ${profiles.length} profiles to sync`);

    let updated = 0;
    let errors = 0;

    // Update app_metadata for each user
    for (const profile of profiles) {
      try {
        const { error: updateError } = await supabase.auth.admin.updateUserById(
          profile.id,
          {
            app_metadata: { role: profile.role },
          }
        );

        if (updateError) {
          console.error(`Error updating ${profile.email}:`, updateError);
          errors++;
        } else {
          console.log(`Updated ${profile.email} with role ${profile.role}`);
          updated++;
        }
      } catch (err) {
        console.error(`Error processing ${profile.email}:`, err);
        errors++;
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: `Synced ${updated} users, ${errors} errors`,
        updated,
        errors,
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