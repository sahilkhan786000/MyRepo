import { NextRequest, NextResponse } from "next/server";
import { createServerClient, isSupabaseConfigured } from "@/lib/supabase";

/**
 * GET personal trainers for logged-in user
 */
export async function GET(request: NextRequest) {
  try {
    if (!isSupabaseConfigured()) {
      console.warn("Supabase not configured, returning mock data");
      return NextResponse.json({ data: [], error: null });
    }

    const supabase = createServerClient();
    if (!supabase) {
      console.warn("Supabase client not initialized, returning mock data");
      return NextResponse.json({ data: [], error: null });
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data, error } = await supabase
      .from("personal_trainers")
      .select("*")
      .eq("owner_id", user.id);

    if (error) {
      console.error("Supabase GET error:", error);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    // Generate signed URLs for each trainer's govt_id_attachment
    const trainersWithUrls = await Promise.all(
      data.map(async (trainer) => {
        let signedUrl = null;
        
        if (trainer.govt_id_attachment) {
          try {
            const { data: urlData, error: urlError } = await supabase.storage
              .from("GOVT_IDS")
              .createSignedUrl(trainer.govt_id_attachment, 24 * 3600); // 24 hour expiry

            if (!urlError && urlData) {
              signedUrl = urlData.signedUrl;
            } else {
              console.error("Error creating signed URL for trainer:", trainer.id, urlError);
            }
          } catch (urlGenerationError) {
            console.error("Error generating URL for trainer:", trainer.id, urlGenerationError);
          }
        }

        return {
          ...trainer,
          govt_id_attachment: signedUrl
        };
      })
    );

    return NextResponse.json({ data: trainersWithUrls, error: null });
  } catch (error: any) {
    console.error("API GET error:", error);
    return NextResponse.json(
      { error: `Internal server error: ${error.message}` },
      { status: 500 }
    );
  }
}

/**
 * POST new personal trainer
 */
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const trainerRaw = formData.get("trainer");
    const trainerData = JSON.parse(trainerRaw as string);
    const govt_id_attachment = formData.get("govt_id_attachment") as File | null;

    console.log("Received trainer data:", trainerData); // Log incoming data

    if (!isSupabaseConfigured()) {
      console.warn("Supabase not configured, simulating POST");
      return NextResponse.json({
        data: { id: Date.now().toString(), ...trainerData },
        error: null,
      });
    }

    const supabase = createServerClient();
    if (!supabase) {
      console.warn("Supabase client not initialized, simulating POST");
      return NextResponse.json({
        data: { id: Date.now().toString(), ...trainerData },
        error: null,
      });
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.log("Authenticated user ID:", user.id); // Log user ID

    let filePath: string | null = null;
    if (govt_id_attachment) {
      const fileExt = govt_id_attachment.name.split(".").pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExt}`;
      filePath = `${user.id}/${fileName}`;
      const { error: uploadError } = await supabase.storage
        .from("GOVT_IDS")
        .upload(filePath, govt_id_attachment);
      if (uploadError) {
        console.error("File upload error:", uploadError);
        return NextResponse.json(
          { error: `File upload failed: ${uploadError.message}` },
          { status: 400 }
        );
      }
    }

    console.log("Inserting trainer data:", { // Log data before insert
      trainer_name: trainerData.trainerName,
      total_pt_amount: trainerData.totalPTAmount,
      amount_paid: trainerData.amountPaid,
      balance_amount: trainerData.balanceAmount,
      pt_start_date: trainerData.ptStartDate,
      pt_end_date: trainerData.ptEndDate,
      govt_id_attachment: filePath,
      owner_id: user.id,
      created_at: new Date().toISOString(),
    });

    const { data, error } = await supabase
      .from("personal_trainers")
      .insert({
        trainer_name: trainerData.trainerName,
        total_pt_amount: trainerData.totalPTAmount,
        amount_paid: trainerData.amountPaid,
        balance_amount: trainerData.balanceAmount,
        pt_start_date: trainerData.ptStartDate,
        pt_end_date: trainerData.ptEndDate,
        govt_id_attachment: filePath,
        owner_id: user.id,
        created_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) {
      console.error("Supabase POST error:", error);
      return NextResponse.json(
        { error: `Failed to add personal trainer: ${error.message}` },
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

/**
 * PUT update personal trainer
 */
export async function PUT(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Personal Trainer ID required" },
        { status: 400 }
      );
    }

    const formData = await request.formData();
    const trainerRaw = formData.get("trainer");
    const trainerData = JSON.parse(trainerRaw as string);
    const govt_id_attachment = formData.get("govt_id_attachment") as File | null;

    if (!isSupabaseConfigured()) {
      console.warn("Supabase not configured, simulating PUT");
      return NextResponse.json({ data: { id, ...trainerData }, error: null });
    }

    const supabase = createServerClient();
    if (!supabase) {
      console.warn("Supabase client not initialized, simulating PUT");
      return NextResponse.json({ data: { id, ...trainerData }, error: null });
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let filePath: string | undefined;
    if (govt_id_attachment) {
      const fileExt = govt_id_attachment.name.split(".").pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExt}`;
      filePath = `${user.id}/${fileName}`;
      const { error: uploadError } = await supabase.storage
        .from("GOVT_IDS")
        .upload(filePath, govt_id_attachment);
      if (uploadError) {
        console.error("File upload error:", uploadError);
        return NextResponse.json(
          { error: `File upload failed: ${uploadError.message}` },
          { status: 400 }
        );
      }
    }

    const { data, error } = await supabase
      .from("personal_trainers")
      .update({
        trainer_name: trainerData.trainerName,
        total_pt_amount: trainerData.totalPTAmount,
        amount_paid: trainerData.amountPaid,
        balance_amount: trainerData.balanceAmount,
        pt_start_date: trainerData.ptStartDate,
        pt_end_date: trainerData.ptEndDate,
        govt_id_attachment: filePath || trainerData.govt_id_attachment,
      })
      .eq("id", id)
      .eq("owner_id", user.id)
      .select()
      .single();

    if (error) {
      console.error("Supabase PUT error:", error);
      return NextResponse.json(
        { error: `Failed to update personal trainer: ${error.message}` },
        { status: 400 }
      );
    }

    return NextResponse.json({ data, error: null });
  } catch (error: any) {
    console.error("API PUT error:", error);
    return NextResponse.json(
      { error: `Internal server error: ${error.message}` },
      { status: 500 }
    );
  }
}

/**
 * DELETE personal trainer
 */
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Personal Trainer ID required" },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      console.warn("Supabase not configured, simulating DELETE");
      return NextResponse.json({ data: { id }, error: null });
    }

    const supabase = createServerClient();
    if (!supabase) {
      console.warn("Supabase client not initialized, simulating DELETE");
      return NextResponse.json({ data: { id }, error: null });
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: existingData, error: fetchError } = await supabase
      .from("personal_trainers")
      .select("govt_id_attachment")
      .eq("id", id)
      .eq("owner_id", user.id)
      .single();

    if (fetchError || !existingData) {
      console.error("Supabase fetch error:", fetchError);
      return NextResponse.json({ error: "Personal trainer not found" }, { status: 404 });
    }

    if (existingData.govt_id_attachment) {
      const { error: deleteError } = await supabase.storage
        .from("GOVT_IDS")
        .remove([existingData.govt_id_attachment]);
      if (deleteError) {
        console.error("File deletion error:", deleteError);
      }
    }

    const { error } = await supabase
      .from("personal_trainers")
      .delete()
      .eq("id", id)
      .eq("owner_id", user.id);

    if (error) {
      console.error("Supabase DELETE error:", error);
      return NextResponse.json(
        { error: `Failed to delete personal trainer: ${error.message}` },
        { status: 400 }
      );
    }

    return NextResponse.json({ data: { id }, error: null });
  } catch (error: any) {
    console.error("API DELETE error:", error);
    return NextResponse.json(
      { error: `Internal server error: ${error.message}` },
      { status: 500 }
    );
  }
}