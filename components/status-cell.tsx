"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { nextStatuses } from "@/lib/transitions";
import { isDonationStatus, type DonationStatus } from "@/lib/schemas";

interface StatusCellProps {
  uuid: string;
  status: DonationStatus;
}

const BADGE = "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium";
const COLORS: Record<DonationStatus, string> = {
  new: "bg-blue-100 text-blue-800",
  pending: "bg-yellow-100 text-yellow-800",
  success: "bg-green-100 text-green-800",
  failure: "bg-red-100 text-red-800",
};

function pickMessage(data: unknown): string {
  if (typeof data === "object" && data !== null) {
    if ("message" in data && typeof data.message === "string") return data.message;
    if ("error" in data && typeof data.error === "string") return data.error;
  }
  return "request failed";
}

export function StatusCell({ uuid, status }: StatusCellProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const allowed = nextStatuses(status);
  if (allowed.length === 0) {
    return <span className={`${BADGE} ${COLORS[status]}`}>{status}</span>;
  }
  function onChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const target = e.target.value;
    if (!isDonationStatus(target) || target === status) return;
    startTransition(async () => {
      setError(null);
      let res: Response;
      try {
        res = await fetch(`/api/donations/${uuid}/status`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: target }),
        });
      } catch {
        setError("network error");
        return;
      }
      if (!res.ok) {
        const data: unknown = await res.json().catch(() => null);
        setError(pickMessage(data));
        return;
      }
      router.refresh();
    });
  }
  return (
    <div className="flex flex-col gap-1">
      <select
        aria-label="Update donation status"
        value={status}
        onChange={onChange}
        disabled={isPending}
        className={`${BADGE} ${COLORS[status]} cursor-pointer border-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-gray-400 ${isPending ? "opacity-70" : ""}`}
      >
        <option value={status} disabled>{status}</option>
        {allowed.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
      {isPending ? <span className="text-xs text-gray-500">saving...</span> : null}
      {error ? <span className="text-xs text-red-600">{error}</span> : null}
    </div>
  );
}
