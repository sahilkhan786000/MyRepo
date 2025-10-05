import { type NextRequest, NextResponse } from "next/server";
import { createServerClient, isSupabaseConfigured } from "@/lib/supabase";

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();

    // Update the member by id and owner_id
    const { error } = await supabase
      .from("members")
      .update(body)
      .eq("id", params.id)
      .eq("owner_id", user.id);

    if (error) {
      console.error("Supabase error:", error);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    const payload = {
      member_id: params.id,
      owner_id: user.id
    }

    // if (body.is_active == true) {
    //   const { data, error: attendanceError } = await supabase
    //     .from('attendance')
    //     .insert(payload);

    //   if (attendanceError) {
    //     console.error("Supabase attendance error:", attendanceError);
    //     return NextResponse.json({ error: attendanceError.message }, { status: 400 });
    //   }
    // }


    if (body.is_active == true) {  
  // Get total check-ins count for this member  
  const { count: totalCheckIns } = await supabase  
    .from("attendance")  
    .select("*", { count: "exact", head: true })  
    .eq("member_id", params.id);  
  
  const { data, error: attendanceError } = await supabase  
    .from('attendance')  
    .insert({  
      member_id: params.id,  
      gym_id: user.id,  
      check_in_datetime: new Date().toISOString(),  
      total_check_ins: (totalCheckIns || 0) + 1,  
      date: new Date().toISOString().split('T')[0],  
      owner_id: user.id  
    })  
    .select()  
    .single();  
  
  if (attendanceError) {  
    console.error("Supabase attendance error:", attendanceError);  
    return NextResponse.json({ error: attendanceError.message }, { status: 400 });  
  }  
  
  
  // Update or create streak record  
  const checkInDate = new Date().toISOString().split('T')[0];  
  const { data: existingStreak } = await supabase  
    .from("streaks")  
    .select("*")  
    .eq("member_id", params.id)  
    .eq("date", checkInDate)  
    .single();  
  
  if (existingStreak) {  
    await supabase  
      .from("streaks")  
      .update({  
        total_check_ins: existingStreak.total_check_ins + 1,  
        updated_at: new Date().toISOString(),  
      })  
      .eq("id", existingStreak.id);  
  } else {  
    await supabase  
      .from("streaks")  
      .insert({  
        gym_id: user.id,  
        member_id: params.id,  
        date: checkInDate,  
        present: true,  
        total_check_ins: 1,  
        owner_id: user.id,  
      });  
  }  
}

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Delete the member by id and owner_id
    const { error } = await supabase
      .from("members")
      .delete()
      .eq("id", params.id)
      .eq("owner_id", user.id);

    if (error) {
      console.error("Supabase error:", error);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
