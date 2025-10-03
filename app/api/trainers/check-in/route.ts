import { NextRequest, NextResponse } from "next/server";
import { createServerClient, isSupabaseConfigured } from "@/lib/supabase";

export async function PATCH(request: NextRequest) {
    try {
        if (!isSupabaseConfigured()) {
            return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
        }
        const supabase = createServerClient();
        if (!supabase) {
            return NextResponse.json({ error: "Supabase client not initialized" }, { status: 500 });
        }
        const url = new URL(request.url);
        const id = url.searchParams.get("id");
        if (!id) {
            return NextResponse.json({ error: "Missing trainer id" }, { status: 400 });
        }
        const body = await request.json();
        const updates: any = {};
        if (typeof body.is_on_duty === "boolean") updates.is_on_duty = body.is_on_duty;
        if (body.check_in_time !== undefined) updates.check_in_time = body.check_in_time;
        if (Object.keys(updates).length === 0) {
            return NextResponse.json({ error: "No valid fields to update" }, { status: 400 });
        }
        const { data, error } = await supabase
            .from("trainers")
            .update(updates)
            .eq("id", id)
            .select()
            .single();
        if (error) {
            return NextResponse.json({ error: error.message }, { status: 400 });
        }
        return NextResponse.json({ data, error: null });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
