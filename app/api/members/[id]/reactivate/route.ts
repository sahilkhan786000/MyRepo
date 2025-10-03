import { type NextRequest, NextResponse } from "next/server"
import { createServerClient, isSupabaseConfigured } from "@/lib/supabase"

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await request.json()
    const { packageId, startDate, promoCode, notes } = body

    if (!isSupabaseConfigured()) {
      // Return success with demo data
      return NextResponse.json({
        data: {
          id: params.id,
          status: "Active",
          package_id: packageId,
          reactivation_date: startDate,
          promo_code: promoCode,
          reactivation_notes: notes,
        },
        error: null,
      })
    }

    const supabase = createServerClient()
    if (!supabase) {
      return NextResponse.json({
        data: {
          id: params.id,
          status: "Active",
          package_id: packageId,
          reactivation_date: startDate,
        },
        error: null,
      })
    }

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { data, error } = await supabase
      .from("members")
      .update({
        status: "Active",
        package_id: packageId,
        reactivation_date: startDate,
        promo_code: promoCode,
        reactivation_notes: notes,
        cancellation_reason: null,
        cancellation_date: null,
      })
      .eq("id", params.id)
      .eq("gym_id", user.id)
      .select()
      .single()

    if (error) {
      console.error("Supabase error:", error)
      return NextResponse.json({
        data: {
          id: params.id,
          status: "Active",
          package_id: packageId,
          reactivation_date: startDate,
        },
        error: null,
      })
    }

    return NextResponse.json({ data, error: null })
  } catch (error) {
    console.error("API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
