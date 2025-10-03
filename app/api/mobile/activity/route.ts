import { type NextRequest, NextResponse } from "next/server";
import { createServerClient, isSupabaseConfigured } from "@/lib/supabase";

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
    if (!isSupabaseConfigured()) {
      console.warn("Supabase not configured, returning demo data");
      return NextResponse.json({
        data: [],
        error: null,
        message: "Supabase not configured",
        user_phone: null,
      });
    }

    const supabase = createServerClient();
    if (!supabase) {
      console.warn("Supabase client not initialized, returning demo data");
      return NextResponse.json({
        data: [],
        error: null,
        message: "Supabase client not initialized",
        user_phone: null,
      });
    }

    // Get bearer token from Authorization header
    const authHeader = request.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json(
        {
          data: [],
          error: "Unauthorized: Authentication token missing",
          message: null,
          user_phone: null,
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
          data: [],
          error: "Unauthorized: Invalid or expired token",
          message: null,
          user_phone: null,
        },
        { status: 401 }
      );
    }

    // Get phone number from user metadata
    const phone = user.phone;
    if (!phone) {
      return NextResponse.json(
        {
          data: [],
          error: "Invalid request: Phone number not found in user profile",
          message: null,
          user_phone: null,
        },
        { status: 400 }
      );
    }

    // Normalize the phone number
    const normalizedPhone = normalizePhoneNumber(phone);

    // Get payment data by phone number
    const { data: userActivities, error } = await supabase
      .from("payments")
      .select(
        `
        id,
        created_on,
        amount,
        packages!inner(
          id,
          name,
          description,
          duration_days,
          price,
          activity_ids
        )
      `
      )
      .or(
        `mobile_number.eq.${normalizedPhone},mobile_number.eq.+91${normalizedPhone}`
      )
      .order("created_on", { ascending: false })
      .limit(1);

    if (error) {
      console.error("Payment fetch error:", error);
      return NextResponse.json(
        {
          data: [],
          error: `Failed to fetch payment data: ${error.message}`,
          message: null,
          user_phone: phone,
        },
        { status: 400 }
      );
    }

    if (!userActivities || userActivities.length === 0) {
      return NextResponse.json({
        data: [],
        error: null,
        message: "No payments found for this user",
        user_phone: phone,
      });
    }

    const activity_ids = (userActivities[0] as any).packages?.activity_ids;
    console.log("Latest activity_ids from payment:", activity_ids);

    if (!activity_ids || activity_ids.length === 0) {
      return NextResponse.json({
        data: [],
        error: null,
        message: "No activities found in the user's package",
        user_phone: phone,
        package_info: userActivities[0].packages,
        payment_info: {
          id: userActivities[0].id,
          created_on: userActivities[0].created_on,
          amount: userActivities[0].amount,
        },
      });
    }

    // Fetch activity details
    const { data: activitiesData, error: activitiesError } = await supabase
      .from("activities")
      .select(
        `
        id,
        name,
        description,
        capacity,
        timing,
        created_at,
        owner_id,
        is_active,
        trainer_ids,
        weekdays
      `
      )
      .in("id", activity_ids)
      .eq("is_active", true);

    if (activitiesError) {
      console.error("Activities fetch error:", activitiesError);
      return NextResponse.json(
        {
          data: [],
          error: `Failed to fetch activities: ${activitiesError.message}`,
          message: null,
          user_phone: phone,
        },
        { status: 400 }
      );
    }

    // Transform activities data to the requested format
    const formattedActivities =
      activitiesData?.map((activity) => ({
        activity_name: activity.name || "",
        days: Array.isArray(activity.weekdays) ? activity.weekdays : [],
        registered: true, // Since these activities are from the user's package
      })) || [];

    // Final successful response
    return NextResponse.json({
      data: formattedActivities,
      error: null,
      message: "Activities data retrieved successfully",
      total_activities: formattedActivities.length,
      user_phone: phone,
      package_info: userActivities[0].packages,
      payment_info: {
        id: userActivities[0].id,
        created_on: userActivities[0].created_on,
        amount: userActivities[0].amount,
      },
    });
  } catch (error: any) {
    console.error("API GET error:", error);
    return NextResponse.json(
      {
        data: [],
        error: `Internal server error: ${error.message}`,
        message: null,
        user_phone: null,
      },
      { status: 500 }
    );
  }
}
