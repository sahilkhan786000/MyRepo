import { NextRequest, NextResponse } from "next/server";  
import { createServerClient, isSupabaseConfigured } from "@/lib/supabase";  
  
export async function GET(request: NextRequest) {  
  try {  
    if (!isSupabaseConfigured()) {  
      return NextResponse.json({ data: [], error: null });  
    }  
  
    const supabase = createServerClient();  
    if (!supabase) {  
      return NextResponse.json({ data: [], error: null });  
    }  
  
    const { data: { user } } = await supabase.auth.getUser();  
    if (!user) {  
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });  
    }  
  
    const { searchParams } = new URL(request.url);  
    const date = searchParams.get("date");  
  
    let query = supabase  
      .from("attendance")  
      .select(`  
        *,  
        members:member_id (  
          first_name,  
          last_name,  
          phone  
        )  
      `)  
      .eq("owner_id", user.id)  
      .order("check_in_datetime", { ascending: false });  
  
    if (date) {  
      query = query.eq("date", date);  
    }  
  
    const { data, error } = await query;  
  
    if (error) {  
      return NextResponse.json({ error: error.message }, { status: 400 });  
    }  
  
    return NextResponse.json({ data, error: null });  
  } catch (error: any) {  
    return NextResponse.json(  
      { error: `Internal server error: ${error.message}` },  
      { status: 500 }  
    );  
  }  
}