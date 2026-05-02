import Link from "next/link";
import type { DonationStatus, PaymentMethod } from "@/lib/schemas";

interface FilterBarProps {
  status?: DonationStatus;
  paymentMethod?: PaymentMethod;
}

const STATUSES: DonationStatus[] = ["new", "pending", "success", "failure"];
const METHODS: PaymentMethod[] = ["cc", "ach", "crypto", "venmo"];

export function FilterBar({ status, paymentMethod }: FilterBarProps) {
  return (
    <section className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
      <form
        method="GET"
        action="/"
        className="flex flex-wrap items-end gap-4"
      >
        <div className="flex flex-col">
          <label
            htmlFor="status"
            className="text-xs font-medium text-gray-600 mb-1"
          >
            Status
          </label>
          <select
            id="status"
            name="status"
            defaultValue={status ?? ""}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm bg-white"
          >
            <option value="">All</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col">
          <label
            htmlFor="paymentMethod"
            className="text-xs font-medium text-gray-600 mb-1"
          >
            Payment method
          </label>
          <select
            id="paymentMethod"
            name="paymentMethod"
            defaultValue={paymentMethod ?? ""}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm bg-white"
          >
            <option value="">All</option>
            {METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="bg-gray-900 text-white text-sm font-medium px-4 py-2 rounded-md hover:bg-gray-800"
        >
          Apply
        </button>
        <Link
          href="/"
          className="text-sm text-gray-600 hover:text-gray-900 underline underline-offset-2"
        >
          Clear filters
        </Link>
      </form>
    </section>
  );
}
