import { type NextRequest, NextResponse } from "next/server";
import { getDonationByUuid } from "@/lib/donations";

interface RouteContext {
  params: Promise<{ uuid: string }>;
}

export async function GET(
  _request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  try {
    const { uuid } = await context.params;
    const donation = await getDonationByUuid(uuid);
    if (!donation) {
      return NextResponse.json(
        { error: "donation not found" },
        { status: 404 },
      );
    }
    return NextResponse.json(donation, { status: 200 });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "internal server error" },
      { status: 500 },
    );
  }
}
