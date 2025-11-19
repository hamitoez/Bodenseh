import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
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

    const users = [
      {
        email: "admin@bodenseh.de",
        password: "Admin123!",
        firstName: "Admin",
        lastName: "Bodenseh",
        role: "ADMIN",
      },
      {
        email: "mitarbeiter@bodenseh.de",
        password: "Mitarbeiter123!",
        firstName: "Max",
        lastName: "Mustermann",
        role: "EMPLOYEE",
      },
    ];

    const results = [];

    for (const user of users) {
      const { data: authUser, error: getUserError } = await supabase.auth.admin.listUsers();
      
      const existingUser = authUser?.users.find(u => u.email === user.email);
      
      if (existingUser) {
        await supabase.auth.admin.deleteUser(existingUser.id);
      }

      const { data: authData, error: authError } = await supabase.auth.admin.createUser({
        email: user.email,
        password: user.password,
        email_confirm: true,
        user_metadata: {
          first_name: user.firstName,
          last_name: user.lastName,
        },
        app_metadata: {
          role: user.role,
        },
      });

      if (authError) {
        results.push({
          email: user.email,
          status: "error",
          error: authError.message,
        });
        continue;
      }

      const { error: profileError } = await supabase
        .from("profiles")
        .insert({
          id: authData.user.id,
          email: user.email,
          first_name: user.firstName,
          last_name: user.lastName,
          role: user.role,
        });

      if (profileError) {
        results.push({
          email: user.email,
          status: "error",
          error: profileError.message,
        });
        continue;
      }

      results.push({
        email: user.email,
        status: "created",
        password: user.password,
        role: user.role,
      });
    }

    const testLocation = {
      name: "Hauptsitz Stuttgart",
      address: "Musterstraße 1, 70173 Stuttgart",
    };

    const { data: existingLocation } = await supabase
      .from("locations")
      .select("name")
      .eq("name", testLocation.name)
      .maybeSingle();

    if (!existingLocation) {
      await supabase.from("locations").insert(testLocation);
      results.push({
        type: "location",
        status: "created",
        name: testLocation.name,
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "Test-Benutzer und Standort erfolgreich erstellt",
        results,
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error: any) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});