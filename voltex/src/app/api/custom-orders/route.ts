import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { generateReferenceCode } from "@/lib/utils";

const CustomOrderSchema = z.object({
  garmentType: z.string().trim().min(2).max(100),
  size: z.string().trim().min(1).max(30),
  colorPreference: z.string().trim().min(2).max(60),
  fabricPreference: z.string().trim().max(100).optional(),
  quantity: z.number().int().positive().max(100),
  budget: z.number().positive().nullable().optional(),
  description: z.string().trim().min(10).max(2000),
  referenceImageUrl: z.string().url().nullable().optional(),
});

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const body = await request.json();
    const parsed = CustomOrderSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid custom order details.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const requestNumber = generateReferenceCode("CST");

    const { data, error } = await supabase
      .from("custom_orders")
      .insert({
        request_number: requestNumber,
        user_id: user.id,
        garment_type: parsed.data.garmentType,
        size: parsed.data.size,
        color_preference: parsed.data.colorPreference,
        fabric_preference: parsed.data.fabricPreference ?? "",
        quantity: parsed.data.quantity,
        budget: parsed.data.budget ?? null,
        description: parsed.data.description,
        reference_image_url: parsed.data.referenceImageUrl ?? null,
        status: "submitted",
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ customOrder: data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to submit custom request." }, { status: 500 });
  }
}
