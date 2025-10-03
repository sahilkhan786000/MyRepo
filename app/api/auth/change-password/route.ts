import { NextRequest, NextResponse } from "next/server";
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";

export async function POST(req: NextRequest) {
  try {
    const { phone, token, new_password } = await req.json();

    if (!phone || !token || !new_password) {
      return NextResponse.json(
        { error: "Phone, OTP token, and new password are required." },
        { status: 400 }
      );
    }

    const supabase = createRouteHandlerClient({ cookies });

    // Verify OTP and sign in the user
    const {
      data: { session },
      error: signInError,
    } = await supabase.auth.verifyOtp({
      phone,
      token,
      type: "sms",
    });

    if (signInError || !session) {
      return NextResponse.json(
        { error: "Invalid OTP or unable to verify." },
        { status: 401 }
      );
    }

    // Now user is signed in, update password
    const { error: updateError } = await supabase.auth.updateUser({
      password: new_password,
    });

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 400 });
    }

    return NextResponse.json({ message: "Password updated successfully." });
  } catch (err) {
    console.error("API Error:", err);
    return NextResponse.json(
      { error: "Internal server error." },
      { status: 500 }
    );
  }
}
