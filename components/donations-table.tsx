import type { Donation } from "@prisma/client";
import { StatusCell } from "@/components/status-cell";
import { formatCurrency, formatDate } from "@/lib/format";
import { isDonationStatus, type DonationStatus } from "@/lib/schemas";

interface DonationsTableProps {
  donations: Donation[];
}

const BADGE_BASE =
  "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium";

function badgeClasses(status: string): string {
  const map: Record<DonationStatus, string> = {
    new: "bg-blue-100 text-blue-800",
    pending: "bg-yellow-100 text-yellow-800",
    success: "bg-green-100 text-green-800",
    failure: "bg-red-100 text-red-800",
  };
  if (status === "new" || status === "pending" || status === "success" || status === "failure") {
    return `${BADGE_BASE} ${map[status]}`;
  }
  return `${BADGE_BASE} bg-gray-100 text-gray-800`;
}

export function DonationsTable({ donations }: DonationsTableProps) {
  if (donations.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-12 shadow-sm text-center">
        <p className="text-gray-500">No donations match the current filters.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            {["UUID", "Amount", "Method", "Nonprofit", "Donor", "Status", "Created"].map((h) => (
              <th
                key={h}
                className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {donations.map((d) => (
            <tr key={d.uuid} className="hover:bg-gray-50">
              <td className="px-4 py-3 text-sm font-mono text-gray-900">
                {d.uuid.slice(0, 8)}...
              </td>
              <td className="px-4 py-3 text-sm text-gray-900 tabular-nums">
                {formatCurrency(d.amount)}
              </td>
              <td className="px-4 py-3 text-sm text-gray-700">
                {d.paymentMethod.toUpperCase()}
              </td>
              <td className="px-4 py-3 text-sm text-gray-700">{d.nonprofitId}</td>
              <td className="px-4 py-3 text-sm text-gray-700">{d.donorId}</td>
              <td className="px-4 py-3 text-sm">
                {isDonationStatus(d.status) ? (
                  <StatusCell uuid={d.uuid} status={d.status} />
                ) : (
                  <span className={badgeClasses(d.status)}>{d.status}</span>
                )}
              </td>
              <td className="px-4 py-3 text-sm text-gray-500 whitespace-nowrap">
                {formatDate(d.createdAt)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
