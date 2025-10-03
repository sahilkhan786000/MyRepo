import { type NextRequest, NextResponse } from "next/server"
import { createServerClient, isSupabaseConfigured } from "@/lib/supabase"

export async function PUT(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        const activityId = searchParams.get("id")
        const body = await request.json()

        if (!activityId) {
            return NextResponse.json({ error: "Activity ID is required" }, { status: 400 })
        }

        const { status } = body;

        // Validation
        if (typeof status === "undefined") {
            return NextResponse.json(
                { error: "status is missing" },
                { status: 400 }
            )
        }

        if (!isSupabaseConfigured()) {
            return NextResponse.json({ data: null, error: null })
        }

        const supabase = createServerClient()
        if (!supabase) {
            return NextResponse.json({ data: null, error: null })
        }

        const {
            data: { user },
        } = await supabase.auth.getUser()

        if (!user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        // Update the activity
        const { data, error } = await supabase
            .from("activities")
            .update({
                is_active: status,
            })
            .eq("id", activityId)
            .eq("owner_id", user.id) // Ensure user can only update their own activities
            .select()

        if (error) {
            console.error("Supabase error:", error)
            return NextResponse.json({ error: "Failed to update activity" }, { status: 500 })
        }

        if (!data || data.length === 0) {
            return NextResponse.json({ error: "Activity not found or unauthorized" }, { status: 404 })
        }

        // If activity is being set to inactive, mark all related credit payments as done (mark=true)
        // This will make their status "done" in payments GET, which checks mark === true
        if (status === false) {
            try {
                const { error: markPaymentsError } = await supabase
                    .from("payments")
                    .update({ mark: true })
                    .eq("activity_id", activityId)
                    .eq("owner_id", user.id)
                    .eq("direction", "credit")
                    .neq("mark", true)

                if (markPaymentsError) {
                    console.error("Failed to mark related payments as done:", markPaymentsError)
                }
            } catch (e) {
                console.error("Unexpected error while marking related payments:", e)
            }
        }

        return NextResponse.json({ data: data[0], error: null })
    } catch (error) {
        console.error("API error:", error)
        return NextResponse.json({ error: "Internal server error" }, { status: 500 })
    }
}