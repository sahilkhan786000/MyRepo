import { type NextRequest, NextResponse } from "next/server"
import { createServerClient, isSupabaseConfigured } from "@/lib/supabase"

// GET - Fetch all packages for logged-in user
export async function GET(request: NextRequest) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ data: [], error: "Supabase not configured" })
    }

    const supabase = createServerClient()
    if (!supabase) {
      return NextResponse.json({ data: [], error: "Failed to create Supabase client" })
    }

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { data, error } = await supabase
      .from("packages")
      .select("*")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Supabase GET error:", error)
      return NextResponse.json({ data: [], error: error.message })
    }

    return NextResponse.json({ data, error: null })
  } catch (error) {
    console.error("API GET error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

// POST - Create a new package
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    if (!body || !body.name || !body.duration_days || !body.price) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json({ error: "Supabase not configured" }, { status: 500 })
    }

    const supabase = createServerClient()
    if (!supabase) {
      return NextResponse.json({ error: "Failed to create Supabase client" }, { status: 500 })
    }

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { data, error } = await supabase
      .from("packages")
      .insert([
        {
          ...body,
          owner_id: user.id,
          is_active: true,
          notification_sent: false
        },
      ])
      .select()
      .single()

    if (error) {
      console.error("Supabase POST error:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ data, error: null })
  } catch (error) {
    console.error("API POST error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

// PUT - Update an existing package
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, ...updateFields } = body

    if (!updateFields.name || !updateFields.duration_days || !updateFields.price) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }


    if (!id) {
      return NextResponse.json({ error: "Package ID is required" }, { status: 400 })
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json({ error: "Supabase not configured" }, { status: 500 })
    }

    const supabase = createServerClient()
    if (!supabase) {
      return NextResponse.json({ error: "Failed to create Supabase client" }, { status: 500 })
    }

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { data, error } = await supabase
      .from("packages")
      .update({
        ...updateFields,
      })
      .eq("id", id)
      .eq("owner_id", user.id)
      .select()
      .single()

    if (error) {
      console.error("Supabase PUT error:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ data, error: null })
  } catch (error) {
    console.error("API PUT error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

// DELETE - Remove a package
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "Package ID is required" }, { status: 400 })
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json({ error: "Supabase not configured" }, { status: 500 })
    }

    const supabase = createServerClient()
    if (!supabase) {
      return NextResponse.json({ error: "Failed to create Supabase client" }, { status: 500 })
    }

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { error } = await supabase
      .from("packages")
      .delete()
      .eq("id", id)
      .eq("owner_id", user.id)

    if (error) {
      console.error("Supabase DELETE error:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ message: "Package deleted successfully", error: null })
  } catch (error) {
    console.error("API DELETE error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}