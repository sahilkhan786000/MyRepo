import { NextRequest, NextResponse } from "next/server";
import { createServerClient, isSupabaseConfigured } from "@/lib/supabase";
import { demoMembers } from "@/lib/demo-data";

// ✅ GET: Return all members for the current user
export async function GET(request: NextRequest) {
  try {
    if (!isSupabaseConfigured()) {
      console.warn("Supabase not configured, returning demo data");
      return NextResponse.json({ data: demoMembers, error: null });
    }

    const supabase = createServerClient();
    if (!supabase) {
      console.warn("Supabase client not initialized, returning demo data");
      return NextResponse.json({ data: demoMembers, error: null });
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data, error } = await supabase
      .from("members")
      .select("*")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Supabase GET error:", error);
      return NextResponse.json(
        { error: `Failed to fetch members: ${error.message}` },
        { status: 400 }
      );
    }

    return NextResponse.json({ data: data || [], error: null });
  } catch (error: any) {
    console.error("API GET error:", error);
    return NextResponse.json(
      { error: `Internal server error: ${error.message}` },
      { status: 500 }
    );
  }
}

// ✅ POST: Create new member(s) - supports both single and multiple
export async function POST(req: Request) {
  try {
    if (!isSupabaseConfigured()) {
      console.warn("Supabase not configured, cannot process POST request");
      return NextResponse.json({ error: "Supabase is not configured" }, { status: 503 });
    }

    const supabase = createServerClient();
    if (!supabase) {
      console.warn("Supabase client not initialized, cannot process POST request");
      return NextResponse.json({ error: "Supabase client not initialized" }, { status: 503 });
    }

    // Get authenticated user
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();

    // 🔍 Normalize input: single object or array
    const inputArray = Array.isArray(body) ? body : [body];
    const insertedMembers = [];

    for (const entry of inputArray) {
      const { member, payment } = entry;

      if (!member) {
        return NextResponse.json(
          { error: "Missing 'member' in one of the request items." },
          { status: 400 }
        );
      }

      // Find personal trainer id if supplied
      let personal_trainer_id = null;
      if (member.personal_trainer && member.personal_trainer_name) {
        const { data: trainers, error: trainerError } = await supabase
          .from("trainers")
          .select("id, first_name, last_name");

        if (trainerError) {
          console.error("Error fetching trainers:", trainerError);
          return NextResponse.json({ error: trainerError.message }, { status: 400 });
        }

        const found = trainers?.find(
          (t) =>
            (t.first_name + (t.last_name ? ` ${t.last_name}` : "")).trim() ===
            member.personal_trainer_name.trim()
        );
        if (found) personal_trainer_id = found.id;
      }

      // Prepare insert object
      const insertMember = {
        member_id: member.member_id,
        is_active: false,
        first_name: member.first_name,
        middle_name: member.middle_name,
        last_name: member.last_name,
        email: member.email,
        phone: member.phone,
        date_of_birth: member.date_of_birth,
        gender: member.gender,
        weight: member.weight || null,
        height_feet: member.height_feet,
        height_inches: member.height_inches,
        address: member.address || null,
        blood_group: member.blood_group || null,
        medical_condition: member.medical_condition || null,
        emergency_contact: member.emergency_contact
          ? JSON.stringify(member.emergency_contact)
          : null,
        goals: member.goals || null,
        referred_by: member.referred_by || null,
        balance: member.balance || 0,
        notes: member.notes || null,
        personal_trainer_opted: !!member.personal_trainer,
        personal_trainer: personal_trainer_id,
        govt_id_type: member.govt_id_type || null,
        govt_id_num: member.govt_id_num || null,
        govt_id_attachment: member.govt_id_attachment || null,
        rating: member.rating || null,
        owner_id: user.id,  // 🔒 Security: Use authenticated user ID instead of request body
        cancellation_reason: member.cancellation_reason || null,
        cancellation_date: member.cancellation_date || null,
      };

      // Insert member
      const { data: memberData, error: memberError } = await supabase
        .from("members")
        .insert([insertMember])
        .select();

      if (memberError) {
        console.error("Supabase POST error:", memberError);
        return NextResponse.json({ error: memberError.message }, { status: 400 });
      }

      const insertedMember = memberData?.[0];

      // 💰 Handle payment insertion if payment details are provided
      if (payment && insertedMember) {
        try {
          // Fetch package details if package_id is provided to calculate duration
          let durationDays = 0;
          if (payment.package_id) {
            const { data: packages, error: packageError } = await supabase
              .from("packages")
              .select("id, name, duration_days")
              .eq("owner_id", user.id)
              .eq("id", payment.package_id)
              .single();

            if (packageError) {
              console.error("Package fetch error:", packageError);
              // Continue without package duration
            } else {
              durationDays = packages?.duration_days || 0;
            }
          }



          // Calculate due date
          let newDueDate = payment.due_date ? new Date(payment.due_date) : new Date();
          if (durationDays > 0) {
            newDueDate.setDate(newDueDate.getDate() + durationDays);
          }

          const paymentPayload = {
            member_id: insertedMember.id,
            package_id: payment.package_id || null,
            amount: payment.amount,
            direction: payment.direction || "credit",
            due_date: newDueDate.toISOString(),
            description: payment.description || "",
            owner_id: user.id,
            mobile_number: payment.mobile_number || member.phone,
            member_name: payment.member_name || `${member.first_name} ${member.last_name || ''}`.trim(),
            joining_date: payment.joining_date || payment.due_date || new Date().toISOString().split('T')[0],
          };

          const { data: paymentData, error: paymentError } = await supabase
            .from("payments")
            .insert([paymentPayload])
            .select(`
              *,
              members!inner(phone, owner_id),
              packages(name)
            `);

          if (paymentError) {
            console.error("Payment insert error:", paymentError);
            // Log error but don't fail the member creation
            // You could also choose to rollback member creation here if needed
          } else {
            // Mark all previous credit payments for this member as completed (excluding the newly inserted one)
            const newPaymentId = paymentData?.[0]?.id;
            const memberId = insertedMember.id;

            if (payment.direction === 'credit' && payment.description !== "PT session Fee" && memberId && newPaymentId) {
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
                // Do not fail the whole request; continue
              }
            }

            console.log("Payment successfully inserted:", paymentData?.[0]);
          }
        } catch (paymentInsertError) {
          console.error("Error during payment insertion:", paymentInsertError);
          // Continue with member creation even if payment fails
        }
      }

      // Handle personal trainer insertion if PT details are provided  
      if (member.personal_trainer_opted && member.personal_trainer && insertedMember) {  
        try {  
          const ptData = {  
            member_id: insertedMember.id,  
            gym_id: user.id,  
            trainer_id: personal_trainer_id, // Already resolved from lines 91-108  
            trainer_name: member.personal_trainer_name || "Unknown Trainer",  
            total_pt_amount: member.pt_total_amount || 0,  
            amount_paid: member.pt_amount_paid || 0,  
            balance_amount: member.pt_balance_amount || 0,  
            pt_start_date: member.pt_start_date || new Date().toISOString().split('T')[0],  
            pt_end_date: member.pt_end_date || null,  
            govt_id_attachment: null, // File uploads handled separately  
            owner_id: user.id,  
            created_at: new Date().toISOString(),  
          };  
  
          const { data: ptRecord, error: ptError } = await supabase  
            .from("personal_trainers")  
            .insert([ptData])  
            .select();  
  
          if (ptError) {  
            console.error("PT insert error:", ptError);  
            // Log but don't fail member creation  
          } else {  
            console.log("Personal trainer record created:", ptRecord?.[0]);  
          }  
        } catch (ptInsertError) {  
          console.error("Error during PT insertion:", ptInsertError);  
        }  
      }

      insertedMembers.push(insertedMember);
    }

    // Return appropriate format based on input
    if (Array.isArray(body)) {
      return NextResponse.json({ members: insertedMembers }, { status: 201 });
    } else {
      return NextResponse.json({ member: insertedMembers[0] }, { status: 201 });
    }

  } catch (error: any) {
    console.error("API POST error:", error);
    return NextResponse.json(
      { error: `Internal server error: ${error.message}` },
      { status: 500 }
    );
  }
}


// ✅ PUT: Update member status
export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    if (!isSupabaseConfigured()) {
      console.warn("Supabase not configured, cannot process PUT request");
      return NextResponse.json({ error: "Supabase is not configured" }, { status: 503 });
    }

    const supabase = createServerClient();
    if (!supabase) {
      console.warn("Supabase client not initialized, cannot process PUT request");
      return NextResponse.json({ error: "Supabase client not initialized" }, { status: 503 });
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = params;
    if (!id) {
      return NextResponse.json({ error: "Member ID is required" }, { status: 400 });
    }

    const body = await req.json();
    const { is_active } = body;

    const { data, error } = await supabase
      .from("members")
      .update({ is_active })
      .eq("id", id)
      .eq("owner_id", user.id)
      .select();

    if (error) {
      console.error("Supabase PUT error:", error);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (!data || data.length === 0) {
      return NextResponse.json({ error: "Member not found or unauthorized" }, { status: 404 });
    }

    return NextResponse.json({ data: data[0] }, { status: 200 });
  } catch (error: any) {
    console.error("API PUT error:", error);
    return NextResponse.json(
      { error: `Internal server error: ${error.message}` },
      { status: 500 }
    );
  }
}
