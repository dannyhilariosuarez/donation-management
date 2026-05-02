import { type NextRequest, NextResponse } from "next/server";
import { getDonationByUuid, updateStatus } from "@/lib/donations";
import { DonationStatusSchema, UpdateStatusSchema } from "@/lib/schemas";
import { canTransition } from "@/lib/transitions";
import { emitWebhook } from "@/lib/webhooks";

interface RouteContext {
  params: Promise<{ uuid: string }>;
}

export async function PATCH(
  request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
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

    const parsed = UpdateStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "invalid payload",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const { uuid } = await context.params;
    const donation = await getDonationByUuid(uuid);
    if (!donation) {
      return NextResponse.json(
        { error: "donation not found" },
        { status: 404 },
      );
    }

    const currentParse = DonationStatusSchema.safeParse(donation.status);
    if (!currentParse.success) {
      console.error(
        `donation ${uuid} has unrecognized status: ${donation.status}`,
      );
      return NextResponse.json(
        { error: "internal server error" },
        { status: 500 },
      );
    }
    const current = currentParse.data;
    const target = parsed.data.status;

    if (target === current) {
      return NextResponse.json(
        {
          error: "duplicate status update",
          message: "donation is already in this status",
        },
        { status: 409 },
      );
    }

    if (!canTransition(current, target)) {
      return NextResponse.json(
        {
          error: "invalid status transition",
          message: `cannot transition from ${current} to ${target}`,
        },
        { status: 422 },
      );
    }

    const updated = await updateStatus(uuid, target);
    if (target === "success" || target === "failure") {
      emitWebhook(`donation.${target}`, updated);
    }
    return NextResponse.json(updated, { status: 200 });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "internal server error" },
      { status: 500 },
    );
  }
}
