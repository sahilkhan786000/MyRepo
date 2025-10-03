import { NextRequest, NextResponse } from "next/server";
import { createServerClient, isSupabaseConfigured } from "@/lib/supabase";

export async function GET(request: NextRequest) {
    try {
        if (!isSupabaseConfigured()) {
            return NextResponse.json({ data: {}, error: null });
        }

        const supabase = createServerClient();
        if (!supabase) {
            return NextResponse.json({ data: {}, error: null });
        }

        const {
            data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        // Get the latest payment for each member
        const { data, error } = await supabase
            .from("payments")
            .select(`
        id,
        member_id,
        mobile_number,
        package_id,
        amount,
        mark,
        due_date,
        joining_date,
        created_on,
        direction
        `)
        .eq("direction", "credit")
        .eq("owner_id", user.id)
        .neq("description", "PT session Fee")
        .order("created_on", { ascending: false });

        if (error) {
            console.error("Supabase error:", error);
            return NextResponse.json(
                { error: `Failed to fetch latest payments: ${error.message}` },
                { status: 400 }
            );
        }

        // Group by mobile_number and get the latest payment for each member
        const latestPayments: { [key: string]: any } = {};

        data?.forEach((payment) => {
            const mobileNumber = payment.mobile_number;
            if (!latestPayments[mobileNumber] ||
                new Date(payment.created_on) > new Date(latestPayments[mobileNumber].created_on)) {
                latestPayments[mobileNumber] = payment;
            }
        });

        return NextResponse.json({ data: latestPayments, error: null });
    } catch (error: any) {
        console.error("API error:", error);
        return NextResponse.json(
            { error: `Internal server error: ${error.message}` },
            { status: 500 }
        );
    }
}