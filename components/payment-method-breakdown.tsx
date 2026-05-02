import { formatCurrency } from "@/lib/format";
import type { PaymentMethodStats } from "@/lib/donations";
import type { PaymentMethod } from "@/lib/schemas";

interface PaymentMethodBreakdownProps {
  byPaymentMethod: Record<PaymentMethod, PaymentMethodStats>;
}

const METHODS: PaymentMethod[] = ["cc", "ach", "crypto", "venmo"];

export function PaymentMethodBreakdown({
  byPaymentMethod,
}: PaymentMethodBreakdownProps) {
  return (
    <section>
      <h2 className="text-sm font-medium text-gray-500 mb-3">
        Payment methods
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {METHODS.map((method) => {
          const entry = byPaymentMethod[method];
          return (
            <div
              key={method}
              className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm"
            >
              <div className="text-sm font-medium text-gray-500">
                {method.toUpperCase()}
              </div>
              <div className="mt-2 text-2xl font-semibold text-gray-900">
                {formatCurrency(entry.total)}
              </div>
              <div className="mt-1 text-sm text-gray-500">
                {entry.count} {entry.count === 1 ? "donation" : "donations"}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
