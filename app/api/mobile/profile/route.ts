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
        data: null,
        error: null,
        message: "Supabase not configured",
      });
    }

    const supabase = createServerClient();
    if (!supabase) {
      console.warn("Supabase client not initialized, returning demo data");
      return NextResponse.json({
        data: null,
        error: null,
        message: "Supabase client not initialized",
      });
    }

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

    // Get member data by phone number, excluding rating
    const { data: memberData, error } = await supabase
      .from("members")
      .select(
        `
        id,
        member_id,
        first_name,
        middle_name,
        last_name,
        email,
        phone,
        date_of_birth,
        gender,
        weight,
        height_feet,
        height_inches,
        address,
        blood_group,
        medical_condition,
        emergency_contact,
        goals,
        referred_by,
        balance,
        notes,
        personal_trainer_opted,
        personal_trainer,
        govt_id_type,
        govt_id_num,
        govt_id_attachment,
        owner_id,
        created_at,
        cancellation_reason,
        cancellation_date,
        country_code,
        is_active
      `
      )
      .or(`phone.eq.${normalizedPhone},phone.eq.+91${normalizedPhone}`)
      .single();

    if (error) {
      // If no member found (likely error.code === 'PGRST116')
      if (error.code === "PGRST116") {
        return NextResponse.json({
          data: null,
          error: null,
          message: "No member found with this phone number",
        });
      }

      console.error("Member fetch error:", error);
      return NextResponse.json(
        {
          data: null,
          error: `Failed to fetch member data: ${error.message}`,
          message: null,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      data: memberData,
      error: null,
      message: "Member data retrieved successfully",
    });
  } catch (error: any) {
    console.error("API GET error:", error);
    return NextResponse.json(
      {
        data: null,
        error: `Internal server error: ${error.message}`,
        message: null,
      },
      { status: 500 }
    );
  }
}
