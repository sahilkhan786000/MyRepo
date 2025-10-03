import { NextRequest, NextResponse } from "next/server";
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

export async function POST(req: NextRequest) {
  try {
    const { phone, token } = await req.json();

    if (!phone || !token) {
      return NextResponse.json(
        { error: "Phone number and token are required." },
        { status: 400 }
      );
    }

    const supabase = createRouteHandlerClient({ cookies });

    const { data, error } = await supabase.auth.verifyOtp({
      phone,
      token,
      type: "sms",
    });

    if (error) {
      console.error("Supabase OTP verification error:", error);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    const { user, session } = data || {};
    if (!user || !session) {
      return NextResponse.json(
        { error: "User not found or OTP verification failed." },
        { status: 401 }
      );
    }

    const normalizedPhone = normalizePhoneNumber(phone);
    console.log("Raw phone:", phone, "Normalized phone:", normalizedPhone);

    // Check for member record
    const { data: memberData } = await supabase
      .from("members")
      .select("id, owner_id, phone")
      .or(`phone.eq.${normalizedPhone},phone.eq.+91${normalizedPhone}`)
      .single();

    // Check for trainer record
    const { data: trainerData } = await supabase
      .from("trainers")
      .select("id, phone")
      .or(`phone.eq.${normalizedPhone},phone.eq.+91${normalizedPhone}`)
      .single();

    if (!memberData && !trainerData) {
      console.warn(`No member or trainer found for phone: ${normalizedPhone}`);
      return NextResponse.json(
        { error: "No member or trainer found with matching phone number" },
        { status: 404 }
      );
    }

    const userRole = memberData ? "member" : trainerData ? "trainer" : "unknown";
    console.log("Found role:", userRole, "Member:", memberData, "Trainer:", trainerData);

    return NextResponse.json({
      success: true,
      user,
      userRole,
      accessToken: session.access_token,
      memberId: memberData?.id || null,
      trainerId: trainerData?.id || null,
    });
  } catch (err: any) {
    console.error("API Error:", err);
    return NextResponse.json(
      { error: `Internal server error: ${err.message}` },
      { status: 500 }
    );
  }
}