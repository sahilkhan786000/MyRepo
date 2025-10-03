import { NextRequest, NextResponse } from "next/server";
import { createServerClient, isSupabaseConfigured } from "@/lib/supabase";

type Member = {
    first_name: string;
    middle_name: string | null;
    last_name: string;
    phone: string;
};

type Trainer = {
    session_fee: number;
};

type Session = {
    member_id: string;
    members: Member;
    trainers: Trainer;
};

type MemberStats = {
    member_id: string;
    full_name: string;
    phone: string;
    amount: number;
    owner_id: string | null;
    mark: boolean;
    joining_date: string | null;
    due_date: string | null;
    payment_modes: string;
    direction: string;
    description: string;
};

export async function GET(request: NextRequest) {
    try {
        if (!isSupabaseConfigured()) {
            console.warn("Supabase not configured, simulating GET");
            return NextResponse.json({
                data: {},
                error: null,
            });
        }

        const supabase = createServerClient();
        if (!supabase) {
            console.warn("Supabase client not initialized, simulating GET");
            return NextResponse.json({
                data: {},
                error: null,
            });
        }

        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        // Get current month's start and end dates
        const currentDate = new Date();
        const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
        const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1);

        // STEP 1: Fetch monthly_tasks first to check if processing is needed
        const { data: lastInsertion, error: lastInsertionError } = await supabase
            .from('monthly_tasks')
            .select('*')
            .eq("owner_id", user.id)
            .order("created_at", { ascending: false })
            .limit(1);

        if (lastInsertionError) {
            console.error("Supabase query error:", lastInsertionError);
            return NextResponse.json(
                { error: `Failed to fetch monthly tasks: ${lastInsertionError.message}` },
                { status: 400 }
            );
        }

        // STEP 2: Check if we need to process data for this month
        let shouldProcessData = true;
        let sessionStartDate = startOfMonth;

        if (lastInsertion && lastInsertion.length > 0) {
            const lastTask = lastInsertion[0];
            const lastTaskDate = new Date(lastTask.created_at);
            
            // Check if the last task is from the current month
            if (lastTaskDate >= startOfMonth && lastTaskDate < endOfMonth) {
                console.log("Monthly task already completed for this month");
                return NextResponse.json({
                    data: { 
                        message: "Monthly task already completed for this month",
                        memberRevenue: {}
                    },
                    error: null
                });
            } else {
                // If last task is from previous month, use that date + time as start date
                sessionStartDate = lastTaskDate;
                console.log("Processing data from last task date:", sessionStartDate);
            }
        }

        // STEP 3: Fetch sessions only if processing is needed
        if (!shouldProcessData) {
            return NextResponse.json({
                data: { memberRevenue: {} },
                error: null
            });
        }

        // Add specific time to session start date (e.g., from the exact time of last insertion or start of month)
        const sessionStartDateTime = sessionStartDate.toISOString();
        const endOfMonthDateTime = endOfMonth.toISOString();

        console.log("Fetching sessions from:", sessionStartDateTime, "to:", endOfMonthDateTime);

        // Fetch all sessions from the specified start date/time with member and trainer details
        const { data: sessions, error } = await supabase
            .from('personal_trainer_sessions')
            .select(`
                member_id,
                members!inner(
                    first_name,
                    middle_name,
                    last_name,
                    phone
                ),
                trainers!inner(
                    session_fee
                )
            `)
            .eq('owner_id', user.id)
            .gte('session_date', sessionStartDateTime)
            .lt('session_date', endOfMonthDateTime) as unknown as { data: Session[] | null; error: any };

        if (error) {
            console.error("Supabase query error:", error);
            return NextResponse.json(
                { error: `Failed to fetch member revenue: ${error.message}` },
                { status: 400 }
            );
        }

        // Process the data to group by member and calculate total amounts
        const memberStats: Record<string, MemberStats> = {};

        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const due_date = yesterday.toISOString().split('T')[0];

        (sessions || []).forEach((session) => {
            const memberId = session.member_id;
            if (!memberStats[memberId]) {
                memberStats[memberId] = {
                    member_id: memberId,
                    full_name: [
                        session.members.first_name,
                        session.members.middle_name,
                        session.members.last_name
                    ].filter(Boolean).join(' '),
                    phone: session.members.phone,
                    amount: 0,
                    owner_id: user.id,
                    mark: false,
                    joining_date: null,
                    payment_modes: "Cash",
                    direction: "credit",
                    description: "PT session Fee",
                    due_date: due_date,
                };
            }
            memberStats[memberId].amount += session.trainers.session_fee;
        });

        // STEP 4: Insert data only if there are member stats to insert
        if (Object.keys(memberStats).length > 0) {
            console.log("Inserting memberStats into payments table");

            // Prepare array of insert data for payments
            const paymentInserts = Object.values(memberStats).map(stat => ({
                member_id: stat.member_id,
                member_name: stat.full_name,
                mobile_number: stat.phone,
                amount: stat.amount,
                direction: stat.direction,
                payment_modes: stat.payment_modes,
                description: stat.description,
                owner_id: stat.owner_id,
                joining_date: stat.joining_date,
                due_date: stat.due_date,
                mark: stat.mark
            }));

            // Insert into payments table using Supabase client
            const { data: insertData, error: insertError } = await supabase
                .from('payments')
                .insert(paymentInserts);

            if (insertError) {
                console.error("Failed to insert payments:", insertError);
                return NextResponse.json({ error: `Failed to insert payments: ${insertError.message}` }, { status: 400 });
            }

            console.log("Successfully inserted payment records:", insertData);

            // After successful payment insertion, insert owner_id into monthly_tasks with current timestamp
            const { data: monthlyTaskData, error: monthlyTaskError } = await supabase
                .from('monthly_tasks')
                .insert([{ owner_id: user.id }]);

            if (monthlyTaskError) {
                console.error("Failed to insert into monthly_tasks:", monthlyTaskError);
                return NextResponse.json({ error: `Failed to insert monthly task: ${monthlyTaskError.message}` }, { status: 400 });
            }

            console.log("Successfully inserted monthly task record:", monthlyTaskData);
        }

        return NextResponse.json({
            data: {
                memberRevenue: memberStats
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
