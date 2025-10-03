import { type NextRequest, NextResponse } from "next/server";
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";

// Helper function to normalize phone numbers
const normalizePhoneNumber = (phone: string): string => {
  // Remove all non-digits and ensure the result is the 10-digit number (without country code)
  let normalized = phone.replace(/[^\d]/g, "");
  // If the number includes a country code like +91, remove it
  if (normalized.startsWith("91") && normalized.length === 12) {
    normalized = normalized.slice(2); // Remove +91
  }
  return normalized;
};

export async function GET(request: NextRequest) {
  try {
    const supabase = createRouteHandlerClient({ cookies });

    // Get bearer token from Authorization header
    const authHeader = request.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json(
        {
          data: null,
          error: "Unauthorized: Authentication token missing",
          message: null,
        },
        { status: 401 }
      );
    }
    const token = authHeader.replace("Bearer ", "");

    // Verify the token and get the user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json(
        {
          data: null,
          error: "Unauthorized: Invalid or expired token",
          message: null,
        },
        { status: 401 }
      );
    }

    // Get phone number from user metadata
    const phone = user.phone;
    if (!phone) {
      return NextResponse.json(
        {
          data: null,
          error: "Invalid request: Phone number not found in user profile",
          message: null,
        },
        { status: 400 }
      );
    }

    // Normalize the phone number
    const normalizedPhone = normalizePhoneNumber(phone);

    // Check if the phone number exists in members or trainers table to get owner_id
    let ownerId: string | null = null;

    // Query members table with both normalized and +91-prefixed phone numbers
    const { data: memberData, error: memberError } = await supabase
      .from("members")
      .select("owner_id, phone")
      .or(`phone.eq.${normalizedPhone},phone.eq.+91${normalizedPhone}`)
      .single();

    if (memberError && memberError.code !== "PGRST116") {
      console.error("Supabase members query error:", memberError);
      return NextResponse.json(
        { data: null, error: "Failed to query member data", message: null },
        { status: 500 }
      );
    }

    if (memberData?.owner_id) {
      ownerId = memberData.owner_id;
    } else {
      // Query trainers table with both normalized and +91-prefixed phone numbers
      const { data: trainerData, error: trainerError } = await supabase
        .from("trainers")
        .select("owner_id, phone")
        .or(`phone.eq.${normalizedPhone},phone.eq.+91${normalizedPhone}`)
        .single();

      if (trainerError && trainerError.code !== "PGRST116") {
        console.error("Supabase trainers query error:", trainerError);
        return NextResponse.json(
          { data: null, error: "Failed to query trainer data", message: null },
          { status: 500 }
        );
      }
      ownerId = trainerData?.owner_id || null;
    }

    if (!ownerId) {
      return NextResponse.json(
        {
          data: null,
          error: "Not found: User not associated with any gym",
          message: null,
        },
        { status: 404 }
      );
    }

    // Fetch gym settings using the owner_id, including latitude and longitude
    const { data: gymData, error: gymError } = await supabase
      .from("gym_settings")
      .select(
        "gym_name, description, open_time, close_time, rating, gym_capacity, gym_size, address, facilities, latitude, longitude"
      )
      .eq("owner_id", ownerId)
      .single();

    if (gymError && gymError.code !== "PGRST116") {
      console.error("Supabase gym settings error:", gymError);
      return NextResponse.json(
        { data: null, error: "Failed to fetch gym information", message: null },
        { status: 500 }
      );
    }

    // Count active members for the gym
    let membersCount = 0;
    const { count, error: countError } = await supabase
      .from("members")
      .select("id", { count: "exact" })
      .eq("owner_id", ownerId)
      .eq("is_active", true);

    if (countError) {
      console.error("Supabase members count error:", countError);
      membersCount = 0; // Set to 0 if counting fails
    } else {
      membersCount = count || 0;
    }

    // If no gym data is found, return empty input fields
    if (!gymData) {
      const emptyGymInfo = {
        name: "",
        description: "",
        operating_hours: "",
        rating: 0,
        review: 0,
        members_count: 0,
        capacity: 0,
        area: "",
        location: "",
        facilities: [],
        latitude: null,
        longitude: null,
      };
      return NextResponse.json(
        {
          data: emptyGymInfo,
          error: null,
          message: "Successfully retrieved gym information",
        },
        { status: 200 }
      );
    }

    // Transform the data to match the requested format
    const gymInfo = {
      name: gymData.gym_name || "",
      description: gymData.description || "",
      operating_hours:
        gymData.open_time && gymData.close_time
          ? `${gymData.open_time} - ${gymData.close_time}`
          : "",
      rating: Number(gymData.rating) || 0,
      review: 0, // Assuming review count is not stored in gym_settings
      members_count: membersCount,
      capacity: Number(gymData.gym_capacity) || 0,
      area: gymData.gym_size || "",
      location: gymData.address || "",
      facilities: Array.isArray(gymData.facilities) ? gymData.facilities : [],
      latitude: Number(gymData.latitude) || null,
      longitude: Number(gymData.longitude) || null,
    };

    return NextResponse.json(
      {
        data: gymInfo,
        error: null,
        message: "Successfully retrieved gym information",
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("API error:", error);
    return NextResponse.json(
      { data: null, error: "Internal server error", message: null },
      { status: 500 }
    );
  }
}
