import { type NextRequest, NextResponse } from "next/server";
import { createServerClient, isSupabaseConfigured } from "@/lib/supabase";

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
    const {
      mobile_number,
      package_id,
      amount,
      payment_modes,
      description,
      direction,
      due_date,
      joining_date,
    } = body;

    if (!mobile_number || !amount) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    if (direction === "credit" && package_id === "custom" && !due_date) {
      return NextResponse.json(
        { error: "Custom packages require an end date" },
        { status: 400 }
      );
    }

    const { data: memberData, error: memberError } = await supabase
      .from("members")
      .select("id, first_name, middle_name, last_name")
      .eq("phone", mobile_number)
      .eq("owner_id", user.id);

    if (memberError) {
      console.error("Member fetch error:", memberError);
      return NextResponse.json(
        { error: "Failed to fetch member" },
        { status: 500 }
      );
    }

    if (memberData.length === 0) {
      console.error("Member not found for mobile number:", mobile_number);
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    let packageData = null;
    let newDueDate = due_date;

    if (package_id && package_id !== "custom" && package_id !== "null") {
      const { data: pkgData, error: packageError } = await supabase
        .from("packages")
        .select("id, duration_days")
        .eq("id", package_id)
        .eq("owner_id", user.id);

      if (packageError) {
        console.error("Package fetch error:", packageError);
        return NextResponse.json(
          { error: "Failed to fetch package" },
          { status: 500 }
        );
      }

      if (pkgData.length === 0) {
        return NextResponse.json(
          { error: "Package not found" },
          { status: 404 }
        );
      }
      packageData = pkgData;

      if (packageData && packageData[0] && joining_date) {
        const startDate = new Date(joining_date);
        startDate.setDate(startDate.getDate() + packageData[0].duration_days);
        newDueDate = startDate.toISOString().split("T")[0];
      }
    }

    const member_name = [
      memberData[0].first_name,
      memberData[0].middle_name,
      memberData[0].last_name,
    ]
      .filter(Boolean)
      .join(" ");

    if (direction === "balance") {
      const load = {
        member_id: memberData[0].id,
        member_name: member_name,
        mobile_number: mobile_number,
        package_id:
          body.package_id && body.package_id !== "null"
            ? body.package_id
            : null,
        amount: Number.parseFloat(body.amount),
        payment_modes: body.payment_modes || "Cash",
        direction: "balance",
        due_date: newDueDate,
        joining_date: joining_date,
        description: description,
        owner_id: user.id,
        payment_id: body.payment_id,
        mark: true,
      };
      const { data, error } = await supabase
        .from("payments")
        .insert(load)
        .select();

      if (error) {
        console.error("Payment insert error:", error);
        return NextResponse.json(
          { error: "Failed to log payment" },
          { status: 500 }
        );
      }

      const { data: updateData, error: updateError } = await supabase
        .from("members")
        .update({ balance: 0 })
        .eq("id", memberData[0].id)
        .eq("owner_id", user.id)
        .select();

      if (updateError) {
        console.error("Failed to update member balance:", updateError);
        return NextResponse.json(
          { error: "Failed to update member balance" },
          { status: 500 }
        );
      }

      return NextResponse.json({
        data: data[0],
        error: null,
        message: "Payment logged successfully",
      });
    }

    const paymentData = {
      member_id: memberData[0].id,
      member_name: member_name,
      mobile_number: mobile_number,
      package_id: package_id === "custom" ? null : package_id,
      amount: Number.parseFloat(amount),
      payment_modes: payment_modes || "Cash",
      direction: direction || "credit",
      due_date: newDueDate,
      joining_date: joining_date,
      description: description,
      owner_id: user.id,
    };

    const { data, error } = await supabase
      .from("payments")
      .insert(paymentData)
      .select();

    if (error) {
      console.error("Payment insert error:", error);
      return NextResponse.json(
        { error: "Failed to log payment" },
        { status: 500 }
      );
    }

    const newPaymentId = data?.[0]?.id;
    const memberId = memberData?.[0]?.id;

    if (direction === "credit" && memberId && newPaymentId) {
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

    return NextResponse.json({
      data: data[0],
      error: null,
      message: "Payment logged successfully",
    });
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
