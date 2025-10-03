import { type NextRequest, NextResponse } from "next/server";
import { createServerClient, isSupabaseConfigured } from "@/lib/supabase";

export async function GET(request: NextRequest) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { data: null, error: "Supabase not configured" },
        { status: 500 }
      );
    }

    const supabase = createServerClient();
    if (!supabase) {
      return NextResponse.json(
        { data: null, error: "Supabase client creation failed" },
        { status: 500 }
      );
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data, error } = await supabase
      .from("gym_settings")
      .select("*")
      .eq("owner_id", user.id);

    if (error) {
      console.error("Supabase error:", error);
      return NextResponse.json(
        { data: null, error: "Failed to fetch gym settings" },
        { status: 500 }
      );
    }

    // Return the first record if it exists, or null if no records are found
    return NextResponse.json(
      { data: data?.[0] || null, error: null },
      { status: 200 }
    );
  } catch (error) {
    console.error("API error:", error);
    return NextResponse.json(
      { data: null, error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { data: null, error: "Supabase not configured" },
        { status: 500 }
      );
    }

    const supabase = createServerClient();
    if (!supabase) {
      return NextResponse.json(
        { data: null, error: "Supabase client creation failed" },
        { status: 500 }
      );
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();

    // Validate and sanitize numeric fields
    const validateNumeric = (value: any, fieldName: string): number | null => {
      if (value === "" || value === null || value === undefined) return null;
      const num = Number(value);
      if (isNaN(num)) throw new Error(`Invalid numeric value for ${fieldName}`);
      return num;
    };

    const payload = {
      gym_name: body.gym_name || "",
      email: body.email || "",
      phone: body.phone || null,
      address: body.address || null,
      description: body.description || null,
      timezone: body.timezone || "India",
      currency: body.currency || "INR",
      open_time: body.open_time || "06:00:00",
      close_time: body.close_time || "22:00:00",
      alert_before_close:
        validateNumeric(body.alert_before_close, "alert_before_close") ?? 30,
      latitude: validateNumeric(body.latitude, "latitude"),
      longitude: validateNumeric(body.longitude, "longitude"),
      city: body.city || null,
      state: body.state || null,
      zip_code: body.zip_code || null,
      country: body.country || "United States",
      owner_name: body.owner_name || null,
      owner_email: body.owner_email || null,
      owner_phone: body.owner_phone || null,
      business_license: body.business_license || null,
      gym_capacity: validateNumeric(body.gym_capacity, "gym_capacity") ?? 50,
      gym_size: body.gym_size || "0 sq ft",
      rating: validateNumeric(body.rating, "rating") ?? 0,
      sections: Array.isArray(body.sections) ? body.sections : [],
      facilities: Array.isArray(body.facilities) ? body.facilities : [],
      owner_id: user.id,
    };

    // Validate required fields
    if (!payload.gym_name || !payload.email) {
      return NextResponse.json(
        { error: "Gym name and email are required" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("gym_settings")
      .insert([payload])
      .select()
      .single();

    if (error) {
      console.error("Insert error:", error);
      return NextResponse.json(
        {
          data: null,
          error: `Failed to create gym settings: ${error.message}`,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({ data, error: null }, { status: 201 });
  } catch (error: any) {
    console.error("Gym settings creation error:", error);
    return NextResponse.json(
      { data: null, error: error.message || "Failed to create gym settings" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { data: null, error: "Supabase not configured" },
        { status: 500 }
      );
    }

    const supabase = createServerClient();
    if (!supabase) {
      return NextResponse.json(
        { data: null, error: "Supabase client creation failed" },
        { status: 500 }
      );
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();

    if (!body.id) {
      return NextResponse.json(
        { error: "Gym settings ID is required" },
        { status: 400 }
      );
    }

    // Validate and sanitize numeric fields
    const validateNumeric = (value: any, fieldName: string): number | null => {
      if (value === "" || value === null || value === undefined) return null;
      const num = Number(value);
      if (isNaN(num)) throw new Error(`Invalid numeric value for ${fieldName}`);
      return num;
    };

    const payload = {
      gym_name: body.gym_name || "",
      email: body.email || "",
      phone: body.phone || null,
      address: body.address || null,
      description: body.description || null,
      timezone: body.timezone || "India",
      currency: body.currency || "INR",
      open_time: body.open_time || "06:00:00",
      close_time: body.close_time || "22:00:00",
      alert_before_close:
        validateNumeric(body.alert_before_close, "alert_before_close") ?? 30,
      latitude: validateNumeric(body.latitude, "latitude"),
      longitude: validateNumeric(body.longitude, "longitude"),
      city: body.city || null,
      state: body.state || null,
      zip_code: body.zip_code || null,
      country: body.country || "United States",
      owner_name: body.owner_name || null,
      owner_email: body.owner_email || null,
      owner_phone: body.owner_phone || null,
      business_license: body.business_license || null,
      gym_capacity: validateNumeric(body.gym_capacity, "gym_capacity") ?? 50,
      gym_size: body.gym_size || "0 sq ft",
      rating: validateNumeric(body.rating, "rating") ?? 0,
      sections: Array.isArray(body.sections) ? body.sections : [],
      facilities: Array.isArray(body.facilities) ? body.facilities : [],
    };

    // Validate required fields
    if (!payload.gym_name || !payload.email) {
      return NextResponse.json(
        { error: "Gym name and email are required" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("gym_settings")
      .update(payload)
      .eq("id", body.id)
      .eq("owner_id", user.id)
      .select()
      .single();

    if (error) {
      console.error("Update error:", error);
      return NextResponse.json(
        {
          data: null,
          error: `Failed to update gym settings: ${error.message}`,
        },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { data: null, error: "Gym settings not found or unauthorized" },
        { status: 404 }
      );
    }

    return NextResponse.json({ data, error: null }, { status: 200 });
  } catch (error: any) {
    console.error("Gym settings update error:", error);
    return NextResponse.json(
      { data: null, error: error.message || "Failed to update gym settings" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { data: null, error: "Supabase not configured" },
        { status: 500 }
      );
    }

    const supabase = createServerClient();
    if (!supabase) {
      return NextResponse.json(
        { data: null, error: "Supabase client creation failed" },
        { status: 500 }
      );
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();

    if (!body.id) {
      return NextResponse.json(
        { error: "Gym settings ID is required" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("gym_settings")
      .delete()
      .eq("id", body.id)
      .eq("owner_id", user.id)
      .select()
      .single();

    if (error) {
      console.error("Delete error:", error);
      return NextResponse.json(
        {
          data: null,
          error: `Failed to delete gym settings: ${error.message}`,
        },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { data: null, error: "Gym settings not found or unauthorized" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { data: null, error: null, message: "Gym settings deleted successfully" },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Gym settings deletion error:", error);
    return NextResponse.json(
      { data: null, error: error.message || "Failed to delete gym settings" },
      { status: 500 }
    );
  }
}
