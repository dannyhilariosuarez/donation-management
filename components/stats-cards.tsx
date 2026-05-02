import { formatCurrency } from "@/lib/format";
import type { DonationStats } from "@/lib/donations";

interface StatsCardsProps {
  stats: DonationStats;
}

interface StatCardProps {
  label: string;
  value: string;
}

function StatCard({ label, value }: StatCardProps) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
      <div className="text-sm font-medium text-gray-500">{label}</div>
      <div className="mt-2 text-3xl font-semibold text-gray-900">{value}</div>
    </div>
  );
}

export function StatsCards({ stats }: StatsCardsProps) {
  const terminal = stats.successCount + stats.failureCount;
  const successRate =
    terminal > 0 ? Math.round((stats.successCount / terminal) * 100) : null;

  return (
    <section>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total raised" value={formatCurrency(stats.total)} />
        <StatCard label="Total donations" value={String(stats.count)} />
        <StatCard label="Success" value={String(stats.successCount)} />
        <StatCard label="Failure" value={String(stats.failureCount)} />
      </div>
      {successRate !== null ? (
        <p className="mt-3 text-sm text-gray-600">
          {successRate}% success rate
        </p>
      ) : null}
    </section>
  );
}
