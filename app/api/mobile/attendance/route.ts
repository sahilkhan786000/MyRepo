import { NextRequest, NextResponse } from "next/server";  
import { createServerClient, isSupabaseConfigured } from "@/lib/supabase";  
  
/**  
 * POST - Mark attendance from mobile app  
 * Body: {  
 *   member_phone: string,  
 *   latitude: number,  
 *   longitude: number,  
 *   check_in_datetime?: string (ISO format)  
 * }  
 */  
export async function POST(request: NextRequest) {  
  try {  
    if (!isSupabaseConfigured()) {  
      return NextResponse.json(  
        { error: "Supabase not configured" },  
        { status: 500 }  
      );  
    }  
  
    const supabase = createServerClient();  
    if (!supabase) {  
      return NextResponse.json(  
        { error: "Failed to initialize Supabase client" },  
        { status: 500 }  
      );  
    }  
  
    // Get authenticated user (gym owner)  
    const authHeader = request.headers.get("Authorization");  
    if (!authHeader) {  
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });  
    }  
  
    const token = authHeader.replace("Bearer ", "");  
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);  
  
    if (authError || !user) {  
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });  
    }  
  
    const body = await request.json();  
    const { member_phone, latitude, longitude, check_in_datetime } = body;  
  
    if (!member_phone) {  
      return NextResponse.json(  
        { error: "member_phone is required" },  
        { status: 400 }  
      );  
    }  
  
    // Normalize phone number (remove +91 prefix if present)  
    const normalizePhone = (phone: string): string => {  
      let normalized = phone.replace(/[^\\d]/g, "");  
      if (normalized.startsWith("91") && normalized.length === 12) {  
        normalized = normalized.slice(2);  
      }  
      return normalized;  
    };  
  
    const normalizedPhone = normalizePhone(member_phone);  
  
    // Find member by phone  
    const { data: memberData, error: memberError } = await supabase  
      .from("members")  
      .select("id, owner_id")  
      .or(`phone.eq.${normalizedPhone},phone.eq.+91${normalizedPhone}`)  
      .single();  
  
    if (memberError || !memberData) {  
      return NextResponse.json(  
        { error: "Member not found" },  
        { status: 404 }  
      );  
    }  
  
    const member_id = memberData.id;  
    const owner_id = memberData.owner_id;  
  
    // Get total check-ins count for this member  
    const { count: totalCheckIns } = await supabase  
      .from("attendance")  
      .select("*", { count: "exact", head: true })  
      .eq("member_id", member_id);  
  
    const checkInTime = check_in_datetime || new Date().toISOString();  
    const checkInDate = new Date(checkInTime).toISOString().split("T")[0];  
  
    // Insert attendance record  
    const { data: attendanceData, error: attendanceError } = await supabase  
      .from("attendance")  
      .insert({  
        member_id,  
        gym_id: owner_id,  
        check_in_datetime: checkInTime,  
        total_check_ins: (totalCheckIns || 0) + 1,  
        latitude: latitude || null,  
        longitude: longitude || null,  
        date: checkInDate,  
        owner_id,  
      })  
      .select()  
      .single();  
  
    if (attendanceError) {  
      console.error("Attendance insert error:", attendanceError);  
      return NextResponse.json(  
        { error: `Failed to mark attendance: ${attendanceError.message}` },  
        { status: 400 }  
      );  
    }  
  
    // Update or create streak record  
    const { data: existingStreak } = await supabase  
      .from("streaks")  
      .select("*")  
      .eq("member_id", member_id)  
      .eq("date", checkInDate)  
      .single();  
  
    if (existingStreak) {  
      // Update existing streak  
      const { error: streakUpdateError } = await supabase  
        .from("streaks")  
        .update({  
          total_check_ins: existingStreak.total_check_ins + 1,  
          updated_at: new Date().toISOString(),  
        })  
        .eq("id", existingStreak.id);  
  
      if (streakUpdateError) {  
        console.error("Streak update error:", streakUpdateError);  
      }  
    } else {  
      // Create new streak record  
      const { error: streakInsertError } = await supabase  
        .from("streaks")  
        .insert({  
          gym_id: owner_id,  
          member_id,  
          date: checkInDate,  
          present: true,  
          total_check_ins: 1,  
          owner_id,  
        });  
  
      if (streakInsertError) {  
        console.error("Streak insert error:", streakInsertError);  
      }  
    }  
  
    return NextResponse.json({  
      success: true,  
      data: attendanceData,  
      message: "Attendance marked successfully",  
    });  
  } catch (error: any) {  
    console.error("API error:", error);  
    return NextResponse.json(  
      { error: `Internal server error: ${error.message}` },  
      { status: 500 }  
    );  
  }  
}  
  
/**  
 * PATCH - Mark checkout from mobile app  
 * Body: {  
 *   attendance_id: string,  
 *   check_out_datetime?: string (ISO format)  
 * }  
 */  
export async function PATCH(request: NextRequest) {  
  try {  
    if (!isSupabaseConfigured()) {  
      return NextResponse.json(  
        { error: "Supabase not configured" },  
        { status: 500 }  
      );  
    }  
  
    const supabase = createServerClient();  
    if (!supabase) {  
      return NextResponse.json(  
        { error: "Failed to initialize Supabase client" },  
        { status: 500 }  
      );  
    }  
  
    const authHeader = request.headers.get("Authorization");  
    if (!authHeader) {  
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });  
    }  
  
    const token = authHeader.replace("Bearer ", "");  
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);  
  
    if (authError || !user) {  
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });  
    }  
  
    const body = await request.json();  
    const { attendance_id, check_out_datetime } = body;  
  
    if (!attendance_id) {  
      return NextResponse.json(  
        { error: "attendance_id is required" },  
        { status: 400 }  
      );  
    }  
  
    const checkOutTime = check_out_datetime || new Date().toISOString();  
  
    // Update attendance record with checkout time  
    const { data, error } = await supabase  
      .from("attendance")  
      .update({ check_out_datetime: checkOutTime })  
      .eq("id", attendance_id)  
      .eq("owner_id", user.id)  
      .select()  
      .single();  
  
    if (error) {  
      console.error("Checkout error:", error);  
      return NextResponse.json(  
        { error: `Failed to mark checkout: ${error.message}` },  
        { status: 400 }  
      );  
    }  
  
    return NextResponse.json({  
      success: true,  
      data,  
      message: "Checkout marked successfully",  
    });  
  } catch (error: any) {  
    console.error("API error:", error);  
    return NextResponse.json(  
      { error: `Internal server error: ${error.message}` },  
      { status: 500 }  
    );  
  }  
}  
  
/**  
 * GET - Fetch attendance history for a member  
 * Query params: member_phone, start_date?, end_date?  
 */  
export async function GET(request: NextRequest) {  
  try {  
    if (!isSupabaseConfigured()) {  
      return NextResponse.json({ data: [], error: null });  
    }  
  
    const supabase = createServerClient();  
    if (!supabase) {  
      return NextResponse.json({ data: [], error: null });  
    }  
  
    const authHeader = request.headers.get("Authorization");  
    if (!authHeader) {  
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });  
    }  
  
    const token = authHeader.replace("Bearer ", "");  
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);  
  
    if (authError || !user) {  
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });  
    }  
  
    const { searchParams } = new URL(request.url);  
    const member_phone = searchParams.get("member_phone");  
    const start_date = searchParams.get("start_date");  
    const end_date = searchParams.get("end_date");  
  
    if (!member_phone) {  
      return NextResponse.json(  
        { error: "member_phone is required" },  
        { status: 400 }  
      );  
    }  
  
    // Normalize phone  
    const normalizePhone = (phone: string): string => {  
      let normalized = phone.replace(/[^\\d]/g, "");  
      if (normalized.startsWith("91") && normalized.length === 12) {  
        normalized = normalized.slice(2);  
      }  
      return normalized;  
    };  
  
    const normalizedPhone = normalizePhone(member_phone);  
  
    // Find member  
    const { data: memberData, error: memberError } = await supabase  
      .from("members")  
      .select("id")  
      .or(`phone.eq.${normalizedPhone},phone.eq.+91${normalizedPhone}`)  
      .single();  
  
    if (memberError || !memberData) {  
      return NextResponse.json(  
        { error: "Member not found" },  
        { status: 404 }  
      );  
    }  
  
    // Build query  
    let query = supabase  
      .from("attendance")  
      .select("*")  
      .eq("member_id", memberData.id)  
      .order("check_in_datetime", { ascending: false });  
  
    if (start_date) {  
      query = query.gte("date", start_date);  
    }  
    if (end_date) {  
      query = query.lte("date", end_date);  
    }  
  
    const { data, error } = await query;  
  
    if (error) {  
      console.error("Fetch error:", error);  
      return NextResponse.json(  
        { error: error.message },  
        { status: 400 }  
      );  
    }  
  
    return NextResponse.json({ data, error: null });  
  } catch (error: any) {  
    console.error("API error:", error);  
    return NextResponse.json(  
      { error: `Internal server error: ${error.message}` },  
      { status: 500 }  
    );  
  }  
}