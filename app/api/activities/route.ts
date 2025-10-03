import { type NextRequest, NextResponse } from "next/server"
import { createServerClient, isSupabaseConfigured } from "@/lib/supabase"

export async function GET(request: NextRequest) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ data: [], error: null })
    }

    const supabase = createServerClient()
    if (!supabase) {
      return NextResponse.json({ data: [], error: null })
    }

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { data, error } = await supabase
      .from("activities")
      .select("*")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Supabase error:", error)
      return NextResponse.json({ data: [], error: null })
    }

    return NextResponse.json({ data: data || [], error: null })
  } catch (error) {
    console.error("API error:", error)
    return NextResponse.json({ data: [], error: null })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    if (!isSupabaseConfigured()) {
      const newActivity = {
        ...body,
        is_active: true
      }
      return NextResponse.json({ data: newActivity, error: null })
    }

    if(!body.name || body.name.trim() === "" || !body.trainer_ids || !Array.isArray(body.trainer_ids) || body.trainer_ids.length === 0) {
      return NextResponse.json(
        { error: "Name and trainer_ids are required fields. At least one trainer must be selected." },
        { status: 400 }
      )
    }

    const supabase = createServerClient()
    if (!supabase) {
      const newActivity = {
        ...body,
        is_active: true,
      }
      return NextResponse.json({ data: newActivity, error: null })
    }

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    
    const { data, error } = await supabase
      .from("activities")
      .insert([{ 
        ...body, 
        is_active: true, 
        owner_id: user.id,
        capacity: Number(body.capacity || 0)
      }])

    if (error) {
      console.error("Supabase error:", error)
      const newActivity = {
        id: Date.now().toString(),
        ...body,
        created_at: new Date().toISOString(),
        is_active: true,
      }
      return NextResponse.json({ data: newActivity, error: null })
    }

    return NextResponse.json({ data, error: null })
  } catch (error) {
    console.error("API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const activityId = searchParams.get("id")

    if (!activityId) {
      return NextResponse.json({ error: "Activity ID is required" }, { status: 400 })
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

    const { data, error } = await supabase
      .from("activities")
      .delete()
      .eq("id", activityId)
      .eq("owner_id", user.id)

    if (error) {
      console.error("Supabase error:", error)
      return NextResponse.json({ data: null, error: null })
    }

    return NextResponse.json({ data, error: null })
  } catch (error) {
    console.error("API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const activityId = searchParams.get("id")
    const body = await request.json()

    if (!activityId) {
      return NextResponse.json({ error: "Activity ID is required" }, { status: 400 })
    }

    const { name, description, capacity, timing, trainer_ids, weekdays } = body

    if(!name || name.trim() === "" || !trainer_ids || !Array.isArray(trainer_ids) || trainer_ids.length === 0) {
      return NextResponse.json(
        { error: "Name and trainer_ids are required fields. At least one trainer must be selected." },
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
        name,
        description,
        capacity: Number(capacity || 0),
        timing,
        trainer_ids,
        weekdays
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

    return NextResponse.json({ data: data[0], error: null })
  } catch (error) {
    console.error("API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}