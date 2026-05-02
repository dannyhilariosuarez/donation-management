import { DonationForm } from "@/components/donation-form";
import { DonationsTable } from "@/components/donations-table";
import { FilterBar } from "@/components/filter-bar";
import { PaymentMethodBreakdown } from "@/components/payment-method-breakdown";
import { StatsCards } from "@/components/stats-cards";
import { getDonations, getStats } from "@/lib/donations";
import {
  DonationStatusSchema,
  PaymentMethodSchema,
  type DonationStatus,
  type PaymentMethod,
} from "@/lib/schemas";

type SearchParams = Record<string, string | string[] | undefined>;

interface PageProps {
  searchParams: Promise<SearchParams>;
}

function pickString(v: string | string[] | undefined): string | undefined {
  if (typeof v === "string") return v;
  if (Array.isArray(v)) return v[0];
  return undefined;
}

export default async function Home({ searchParams }: PageProps) {
  const sp = await searchParams;
  const statusRaw = pickString(sp.status);
  const paymentMethodRaw = pickString(sp.paymentMethod);

  const statusParse = statusRaw
    ? DonationStatusSchema.safeParse(statusRaw)
    : undefined;
  const paymentMethodParse = paymentMethodRaw
    ? PaymentMethodSchema.safeParse(paymentMethodRaw)
    : undefined;

  const status: DonationStatus | undefined = statusParse?.success
    ? statusParse.data
    : undefined;
  const paymentMethod: PaymentMethod | undefined = paymentMethodParse?.success
    ? paymentMethodParse.data
    : undefined;

  const [stats, donations] = await Promise.all([
    getStats(),
    getDonations({ status, paymentMethod }),
  ]);

  return (
    <main className="max-w-6xl mx-auto p-6 sm:p-8 space-y-8">
      <h1 className="text-3xl font-bold tracking-tight text-gray-900">
        Donation Manager
      </h1>
      <DonationForm />
      <StatsCards stats={stats} />
      <PaymentMethodBreakdown byPaymentMethod={stats.byPaymentMethod} />
      <FilterBar status={status} paymentMethod={paymentMethod} />
      <DonationsTable donations={donations} />
    </main>
  );
}
