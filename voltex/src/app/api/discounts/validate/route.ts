import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";

const ValidateSchema = z.object({
  code: z.string().trim().min(1).max(40),
  subtotal: z.number().nonnegative(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = ValidateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid discount request." }, { status: 400 });
    }

    const code = parsed.data.code.toUpperCase();
    const subtotal = parsed.data.subtotal;

    const admin = createAdminClient();
    const { data: discount, error } = await admin
      .from("discount_codes")
      .select("*")
      .eq("code", code)
      .eq("is_active", true)
      .maybeSingle();

    if (error || !discount) {
      return NextResponse.json({ error: "Discount code not found or inactive." }, { status: 404 });
    }

    if (discount.expires_at && new Date(discount.expires_at) < new Date()) {
      return NextResponse.json({ error: "This discount code has expired." }, { status: 400 });
    }

    if (discount.max_uses !== null && discount.uses_count >= discount.max_uses) {
      return NextResponse.json({ error: "Discount usage limit reached." }, { status: 400 });
    }

    if (subtotal < Number(discount.min_order_amount)) {
      return NextResponse.json(
        {
          error: `Minimum order of $${Number(discount.min_order_amount).toFixed(2)} required for this code.`,
        },
        { status: 400 }
      );
    }

    const rawAmount =
      discount.discount_type === "percentage"
        ? (subtotal * Number(discount.discount_value)) / 100
        : Number(discount.discount_value);

    const discountAmount = Math.min(subtotal, Number(rawAmount.toFixed(2)));

    return NextResponse.json({
      code: discount.code,
      description: discount.description,
      discountAmount,
    });
  } catch {
    return NextResponse.json({ error: "Failed to validate discount code." }, { status: 500 });
  }
}
