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
        active_package: null,
        other_packages: [],
        active_trainer: null,
        other_trainers: [],
        member_info: null,
        error: null,
        message: "Supabase not configured",
      });
    }

    const supabase = createServerClient();
    if (!supabase) {
      console.warn("Supabase client not initialized, returning demo data");
      return NextResponse.json({
        active_package: null,
        other_packages: [],
        active_trainer: null,
        other_trainers: [],
        member_info: null,
        error: null,
        message: "Supabase client not initialized",
      });
    }

    // Get bearer token from Authorization header
    const authHeader = request.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json(
        {
          active_package: null,
          other_packages: [],
          active_trainer: null,
          other_trainers: [],
          member_info: null,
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
          active_package: null,
          other_packages: [],
          active_trainer: null,
          other_trainers: [],
          member_info: null,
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
          active_package: null,
          other_packages: [],
          activeFailures: null,
          other_trainers: [],
          member_info: null,
          error: "Invalid request: Phone number not found in user profile",
          message: null,
        },
        { status: 400 }
      );
    }

    // Normalize the phone number
    const normalizedPhone = normalizePhoneNumber(phone);

    // Step 1: Get member details by phone number to find owner_id and personal trainer info
    const { data: memberData, error: memberError } = await supabase
      .from("members")
      .select(
        `
        id,
        owner_id,
        personal_trainer_opted,
        personal_trainer,
        trainers:personal_trainer(
          id,
          member_id,
          first_name,
          middle_name,
          last_name,
          email,
          phone,
          specializations,
          rating,
          session_fee,
          is_on_duty
        )
      `
      )
      .or(`phone.eq.${normalizedPhone},phone.eq.+91${normalizedPhone}`)
      .single();

    if (memberError) {
      console.error("Member fetch error:", memberError);
      return NextResponse.json(
        {
          active_package: null,
          other_packages: [],
          active_trainer: null,
          other_trainers: [],
          member_info: null,
          error: `Failed to fetch member data: ${memberError.message}`,
          message: null,
        },
        { status: 400 }
      );
    }

    if (!memberData) {
      return NextResponse.json(
        {
          active_package: null,
          other_packages: [],
          active_trainer: null,
          other_trainers: [],
          member_info: null,
          error: "Member not found",
          message: null,
        },
        { status: 404 }
      );
    }

    const owner_id = memberData.owner_id;
    const member_id = memberData.id;

    // Step 2: Get active payment with package details (mark = false, direction = credit)
    const { data: activePaymentData, error: activePaymentError } =
      await supabase
        .from("payments")
        .select(
          `
        id,
        amount,
        created_on,
        joining_date,
        due_date,
        packages!inner(
          id,
          name,
          description,
          duration_days,
          price,
          discount,
          activity_ids
        )
      `
        )
        .eq("member_id", member_id)
        .eq("mark", false)
        .eq("direction", "credit")
        .order("created_on", { ascending: false })
        .limit(1);

    if (activePaymentError) {
      console.error("Active payment fetch error:", activePaymentError);
      return NextResponse.json(
        {
          active_package: null,
          other_packages: [],
          active_trainer: null,
          other_trainers: [],
          member_info: null,
          error: `Failed to fetch active payment data: ${activePaymentError.message}`,
          message: null,
        },
        { status: 400 }
      );
    }

    // Step 3: Get all other packages for this gym owner
    const { data: allPackagesData, error: packagesError } = await supabase
      .from("packages")
      .select(
        `
        id,
        name,
        description,
        duration_days,
        price,
        discount,
        activity_ids,
        is_active
      `
      )
      .eq("owner_id", owner_id)
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (packagesError) {
      console.error("Packages fetch error:", packagesError);
      return NextResponse.json(
        {
          active_package: null,
          other_packages: [],
          active_trainer: null,
          other_trainers: [],
          member_info: null,
          error: `Failed to fetch packages: ${packagesError.message}`,
          message: null,
        },
        { status: 400 }
      );
    }

    // Step 4: Get all trainers for this gym owner
    const { data: allTrainersData, error: trainersError } = await supabase
      .from("trainers")
      .select(
        `
        id,
        member_id,
        first_name,
        middle_name,
        last_name,
        email,
        phone,
        specializations,
        employment_type,
        past_experience,
        certifications,
        rating,
        session_fee,
        is_on_duty
      `
      )
      .eq("owner_id", owner_id);

    if (trainersError) {
      console.error("Trainers fetch error:", trainersError);
      return NextResponse.json(
        {
          active_package: null,
          other_packages: [],
          active_trainer: null,
          other_trainers: [],
          member_info: null,
          error: `Failed to fetch trainers: ${trainersError.message}`,
          message: null,
        },
        { status: 400 }
      );
    }

    // Process the data
    const active_package = activePaymentData?.[0]
      ? {
          payment_id: activePaymentData[0].id,
          amount: activePaymentData[0].amount,
          joining_date: activePaymentData[0].joining_date,
          due_date: activePaymentData[0].due_date,
          created_on: activePaymentData[0].created_on,
          package: (activePaymentData[0] as any).packages,
        }
      : null;

    // Filter out the active package from other packages
    const active_package_id = active_package?.package?.id;
    const other_packages =
      allPackagesData?.filter((pkg) => pkg.id !== active_package_id) || [];

    // Process trainer data
    const active_trainer =
      memberData.personal_trainer_opted && (memberData as any).trainers
        ? (memberData as any).trainers
        : null;

    // Add is_personal_trainer flag to all trainers
    const other_trainers =
      allTrainersData?.map((trainer) => ({
        ...trainer,
        is_personal_trainer: trainer.id === active_trainer?.id,
      })) || [];

    return NextResponse.json({
      active_package,
      other_packages,
      active_trainer,
      other_trainers,
      member_info: {
        id: memberData.id,
        owner_id: memberData.owner_id,
        personal_trainer_opted: memberData.personal_trainer_opted,
      },
      error: null,
      message: active_package
        ? "Active package and trainers retrieved successfully"
        : "No active package found, other packages and trainers retrieved",
    });
  } catch (error: any) {
    console.error("API GET error:", error);
    return NextResponse.json(
      {
        active_package: null,
        other_packages: [],
        active_trainer: null,
        other_trainers: [],
        member_info: null,
        error: `Internal server error: ${error.message}`,
        message: null,
      },
      { status: 500 }
    );
  }
}
