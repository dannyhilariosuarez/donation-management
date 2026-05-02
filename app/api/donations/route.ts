import { type NextRequest, NextResponse } from "next/server";
import {
  CreateDonationSchema,
  DonationStatusSchema,
  PaymentMethodSchema,
  type DonationStatus,
  type PaymentMethod,
} from "@/lib/schemas";
import {
  createDonation,
  getDonationByUuid,
  getDonations,
} from "@/lib/donations";

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          error: "invalid payload",
          fieldErrors: { _root: ["malformed JSON body"] },
        },
        { status: 400 },
      );
    }

    const parsed = CreateDonationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "invalid payload",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const existing = await getDonationByUuid(parsed.data.uuid);
    if (existing) {
      return NextResponse.json(
        { error: "donation with this uuid already exists" },
        { status: 409 },
      );
    }

    const donation = await createDonation(parsed.data);
    return NextResponse.json(donation, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "internal server error" },
      { status: 500 },
    );
  }
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const { searchParams } = request.nextUrl;
    const statusParam = searchParams.get("status");
    const paymentMethodParam = searchParams.get("paymentMethod");

    const fieldErrors: Record<string, string[]> = {};
    let status: DonationStatus | undefined;
    let paymentMethod: PaymentMethod | undefined;

    if (statusParam !== null) {
      const r = DonationStatusSchema.safeParse(statusParam);
      if (!r.success) {
        fieldErrors.status = r.error.flatten().formErrors;
      } else {
        status = r.data;
      }
    }

    if (paymentMethodParam !== null) {
      const r = PaymentMethodSchema.safeParse(paymentMethodParam);
      if (!r.success) {
        fieldErrors.paymentMethod = r.error.flatten().formErrors;
      } else {
        paymentMethod = r.data;
      }
    }

    if (Object.keys(fieldErrors).length > 0) {
      return NextResponse.json(
        { error: "invalid query parameter", fieldErrors },
        { status: 400 },
      );
    }

    const donations = await getDonations({ status, paymentMethod });
    return NextResponse.json({ donations }, { status: 200 });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "internal server error" },
      { status: 500 },
    );
  }
}
