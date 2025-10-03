import { type NextRequest, NextResponse } from "next/server";
import { createServerClient, isSupabaseConfigured } from "@/lib/supabase";
import { demoPayments } from "@/lib/demo-data";

export async function GET(request: NextRequest) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ data: demoPayments, error: null });
    }

    const supabase = createServerClient();
    if (!supabase) {
      return NextResponse.json({ data: demoPayments, error: null });
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data, error } = await supabase
      .from("payments")
      .select(
        `
        *,
        members!inner(phone, owner_id),
        packages(name)
      `
      )
      .eq("owner_id", user.id)
      .order("created_on", { ascending: false });

    if (error) {
      console.error("Supabase error:", error);
      return NextResponse.json({ data: demoPayments, error: null });
    }

    const currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);

    const transformedData =
      data?.map((payment) => {
        const dueDate = new Date(payment.due_date);
        dueDate.setHours(0, 0, 0, 0);

        let status: string;
        if (payment.direction === "debit" || payment.mark === true) {
          status = "done";
        } else if (currentDate.getTime() === dueDate.getTime()) {
          status = "complete";
        } else if (currentDate < dueDate) {
          status = "active";
        } else {
          status = "pending";
        }

        return {
          ...payment,
          member_name: payment.member_name,
          mobile_number: payment.members?.phone,
          package_name: payment.packages?.name,
          status,
        };
      }) || [];

    return NextResponse.json({ data: transformedData, error: null });
  } catch (error) {
    console.error("API error:", error);
    return NextResponse.json({ data: demoPayments, error: null });
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ data: [], error: null });
    }

    const supabase = createServerClient();
    if (!supabase) {
      return NextResponse.json({ data: [], error: null });
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();

    let due_date = body.due_date;

    if (body.package_id && body.package_id !== "custom") {
      const { data: packages, error: packageError } = await supabase
        .from("packages")
        .select("id, name, duration_days")
        .eq("owner_id", user.id)
        .eq("id", body.package_id);

      if (packageError || !packages || packages.length === 0) {
        console.error("Package fetch error:", packageError);
        return NextResponse.json(
          { error: "Failed to fetch package details" },
          { status: 500 }
        );
      }

      const joiningDate = new Date(body.joining_date);
      joiningDate.setDate(joiningDate.getDate() + packages[0].duration_days);
      due_date = joiningDate.toISOString().split("T")[0];
    }

    const payload = {
      member_id: body.member_id,
      package_id: body.package_id === "custom" ? null : body.package_id,
      amount: body.amount,
      direction: body.direction,
      due_date: due_date,
      description: body.description,
      owner_id: user.id,
      mobile_number: body.mobile_number,
      member_name: body.member_name,
      joining_date: body.joining_date,
    };

    const { data: insertData, error: insertError } = await supabase
      .from("payments")
      .insert([payload]).select(`
        *,
        members!inner(phone, owner_id),
        packages(name)
      `);
    if (insertError) {
      console.error("Insert error:", insertError);
      return NextResponse.json(
        { error: "Failed to log payment" },
        { status: 500 }
      );
    }

    const newPaymentId = insertData?.[0]?.id;
    const memberId = body.member_id;

    if (
      body.direction === "credit" &&
      body.description !== "PT session Fee" &&
      memberId &&
      newPaymentId
    ) {
      const { error: markPrevError } = await supabase
        .from("payments")
        .update({ mark: true })
        .eq("member_id", memberId)
        .eq("direction", "credit")
        .eq("owner_id", user.id)
        .neq("id", newPaymentId)
        .neq("mark", true);

      if (markPrevError) {
        console.error("Failed to mark previous payments:", markPrevError);
      }
    }

    return NextResponse.json(
      { data: insertData, error: null },
      { status: 200 }
    );
  } catch (error) {
    console.error("Payment logging error:", error);
    return NextResponse.json(
      {
        error: "Failed to log payment",
      },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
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
        { error: "Supabase client creation failed" },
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

    if (!body.id) {
      return NextResponse.json(
        { error: "Payment ID is required" },
        { status: 400 }
      );
    }

    if (body.action === "cancel") {
      const updates = {
        mark: true,
      };

      const { data, error } = await supabase
        .from("payments")
        .update(updates)
        .eq("id", body.id)
        .eq("owner_id", user.id).select(`
          *,
          members!inner(phone, owner_id),
          packages(name)
        `);

      if (error) {
        console.error("Update error:", error);
        return NextResponse.json(
          { error: "Failed to cancel payment" },
          { status: 500 }
        );
      }

      if (!data || data.length === 0) {
        return NextResponse.json(
          { error: "Payment not found or unauthorized" },
          { status: 404 }
        );
      }

      return NextResponse.json({ data: data[0], error: null }, { status: 200 });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Payment update error:", error);
    return NextResponse.json(
      { error: "Failed to update payment" },
      { status: 500 }
    );
  }
}
