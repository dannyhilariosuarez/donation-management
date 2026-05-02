import "server-only";
import type { Donation } from "@prisma/client";

export type WebhookEvent = "donation.success" | "donation.failure";

export function emitWebhook(event: WebhookEvent, donation: Donation): void {
  const payload = {
    event,
    timestamp: new Date().toISOString(),
    data: {
      uuid: donation.uuid,
      amount: donation.amount,
      currency: donation.currency,
      paymentMethod: donation.paymentMethod,
      nonprofitId: donation.nonprofitId,
      donorId: donation.donorId,
      status: donation.status,
      createdAt: donation.createdAt.toISOString(),
      updatedAt: donation.updatedAt.toISOString(),
    },
  };
  console.log(`[webhook] ${JSON.stringify(payload)}`);
}
