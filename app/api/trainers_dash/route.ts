import { NextRequest, NextResponse } from "next/server";
import { createServerClient, isSupabaseConfigured } from "@/lib/supabase";

export async function GET(request: NextRequest) {
    try {
        if (!isSupabaseConfigured()) {
            console.warn("Supabase not configured, simulating GET");
            return NextResponse.json({
                data: { count: 15 }, // Simulated data
                error: null,
            });
        }

        const supabase = createServerClient();
        if (!supabase) {
            console.warn("Supabase client not initialized, simulating GET");
            return NextResponse.json({
                data: { count: 15 }, // Simulated data
                error: null,
            });
        }

        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        // Get all sessions with trainer details for current month
        const { data: sessions, error, count } = await supabase
            .from('personal_trainer_sessions')
            .select(`
                *,
                trainer:trainer_id (
                    first_name,
                    last_name,
                    session_fee,
                    phone
                ),
                members:member_id(
                    first_name,
                    middle_name,
                    last_name,
                    phone
                )
            `)
            .eq('owner_id', user.id)
            .order('session_date', { ascending: false })

        if (error) {
            console.error("Supabase query error:", error);
            return NextResponse.json(
                { error: `Failed to fetch sessions: ${error.message}` },
                { status: 400 }
            );
        }

        // Format the response to include trainer details
        const formattedSessions = sessions.map(session => ({
            ...session,
            trainer_name: [session.trainer.first_name, session.trainer.middle_name, session.trainer.last_name]
                .filter(name => name && name.trim())
                .join(' '),
            session_fee: session.trainer.session_fee,
            phone: session.trainer.phone,
            member_name: [session.members.first_name, session.members.middle_name, session.members.last_name]
                .filter(name => name && name.trim())
                .join(' '),
            member_phone: session.members.phone
        }));

        return NextResponse.json({
            data: {
                count: count || 0,
                sessions: formattedSessions
            },
            error: null
        });
    } catch (error: any) {
        console.error("API GET error:", error);
        return NextResponse.json(
            { error: `Internal server error: ${error.message}` },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    try {
        const requestData = await request.json();
        const { trainer_id, member_id } = requestData;

        // Validate required fields
        if (!trainer_id || !member_id) {
            return NextResponse.json(
                { error: "trainer_id and member_id are required" },
                { status: 400 }
            );
        }

        if (!isSupabaseConfigured()) {
            console.warn("Supabase not configured, simulating POST");
            return NextResponse.json({
                data: {
                    id: Date.now().toString(),
                    trainer_id,
                    member_id
                },
                error: null,
            });
        }

        const supabase = createServerClient();
        if (!supabase) {
            console.warn("Supabase client not initialized, simulating POST");
            return NextResponse.json({
                data: {
                    id: Date.now().toString(),
                    trainer_id,
                    member_id,
                    session_date: new Date().toISOString().split("T")[0]
                },
                error: null,
            });
        }

        const {
            data: { user },
        } = await supabase.auth.getUser();
        if (!user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        // Insert personal trainer session
        const active = await supabase.from("trainers").select("is_on_duty").eq("id", trainer_id).eq("owner_id", user.id).single();

        if(active.data?.is_on_duty === false){
            return NextResponse.json({ error: "Trainer is not on duty" }, { status: 400 });
        }
        
        const { data, error } = await supabase
            .from("personal_trainer_sessions")
            .insert({
                trainer_id,
                member_id,
                session_date: new Date().toISOString().split("T")[0], // Default to today
                owner_id: user.id
            })
            .select()
            .single();

        if (error) {
            console.error("Supabase POST error:", error);
            return NextResponse.json(
                { error: `Failed to create personal trainer session: ${error.message}` },
                { status: 400 }
            );
        }

        return NextResponse.json({ data, error: null });
    } catch (error: any) {
        console.error("API POST error:", error);
        return NextResponse.json(
            { error: `Internal server error: ${error.message}` },
            { status: 500 }
        );
    }
}
