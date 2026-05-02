import "server-only";
import { prisma } from "./db";
import type {
  CreateDonation,
  DonationStatus,
  PaymentMethod,
} from "./schemas";

export interface DonationFilter {
  status?: DonationStatus;
  paymentMethod?: PaymentMethod;
}

export function getDonations(filter: DonationFilter = {}) {
  return prisma.donation.findMany({
    where: {
      ...(filter.status ? { status: filter.status } : {}),
      ...(filter.paymentMethod ? { paymentMethod: filter.paymentMethod } : {}),
    },
    orderBy: { createdAt: "desc" },
  });
}

export function getDonationByUuid(uuid: string) {
  return prisma.donation.findUnique({ where: { uuid } });
}

export function createDonation(input: CreateDonation) {
  return prisma.donation.create({
    data: {
      uuid: input.uuid,
      amount: input.amount,
      currency: input.currency,
      paymentMethod: input.paymentMethod,
      nonprofitId: input.nonprofitId,
      donorId: input.donorId,
      status: input.status,
      createdAt: new Date(input.createdAt),
    },
  });
}

export function updateStatus(uuid: string, status: DonationStatus) {
  return prisma.donation.update({
    where: { uuid },
    data: { status },
  });
}

export interface PaymentMethodStats {
  count: number;
  total: number;
}

export interface DonationStats {
  total: number;
  count: number;
  successCount: number;
  failureCount: number;
  byPaymentMethod: Record<PaymentMethod, PaymentMethodStats>;
}

export async function getStats(): Promise<DonationStats> {
  const [totalAgg, count, successCount, failureCount, groups] =
    await Promise.all([
      prisma.donation.aggregate({ _sum: { amount: true } }),
      prisma.donation.count(),
      prisma.donation.count({ where: { status: "success" } }),
      prisma.donation.count({ where: { status: "failure" } }),
      prisma.donation.groupBy({
        by: ["paymentMethod"],
        _count: { _all: true },
        _sum: { amount: true },
      }),
    ]);

  const byPaymentMethod: Record<PaymentMethod, PaymentMethodStats> = {
    cc: { count: 0, total: 0 },
    ach: { count: 0, total: 0 },
    crypto: { count: 0, total: 0 },
    venmo: { count: 0, total: 0 },
  };

  for (const g of groups) {
    const method = g.paymentMethod;
    if (method === "cc" || method === "ach" || method === "crypto" || method === "venmo") {
      byPaymentMethod[method] = {
        count: g._count._all,
        total: g._sum.amount ?? 0,
      };
    }
  }

  return {
    total: totalAgg._sum.amount ?? 0,
    count,
    successCount,
    failureCount,
    byPaymentMethod,
  };
}
