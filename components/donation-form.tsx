"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

type PaymentMethod = "cc" | "ach" | "crypto" | "venmo";

interface FormState {
  amount: string;
  paymentMethod: PaymentMethod;
  nonprofitId: string;
  donorId: string;
}

const INITIAL: FormState = { amount: "", paymentMethod: "cc", nonprofitId: "", donorId: "" };
const INPUT = "w-full border border-gray-300 rounded-md px-3 py-2 text-sm bg-white";
const LABEL = "text-xs font-medium text-gray-600 mb-1 block";

function pickMessage(data: unknown): string {
  if (typeof data === "object" && data !== null) {
    if ("message" in data && typeof data.message === "string") return data.message;
    if ("error" in data && typeof data.error === "string") return data.error;
  }
  return "request failed";
}

function isPaymentMethod(v: string): v is PaymentMethod {
  return v === "cc" || v === "ach" || v === "crypto" || v === "venmo";
}

export function DonationForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>(INITIAL);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const dollars = parseFloat(form.amount);
    if (!Number.isFinite(dollars) || dollars <= 0) {
      setError("amount must be a positive number");
      return;
    }
    if (!form.nonprofitId.trim() || !form.donorId.trim()) {
      setError("nonprofitId and donorId are required");
      return;
    }
    const body = {
      uuid: crypto.randomUUID(),
      amount: Math.round(dollars * 100),
      currency: "USD",
      paymentMethod: form.paymentMethod,
      nonprofitId: form.nonprofitId.trim(),
      donorId: form.donorId.trim(),
      status: "new",
      createdAt: new Date().toISOString(),
    };
    startTransition(async () => {
      let res: Response;
      try {
        res = await fetch("/api/donations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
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
      setForm(INITIAL);
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <section className="space-y-3">
      <button
        type="button"
        onClick={() => { setOpen((o) => !o); setError(null); }}
        className="bg-gray-900 text-white text-sm font-medium px-4 py-2 rounded-md hover:bg-gray-800"
      >
        {open ? "Cancel" : "+ New donation"}
      </button>
      {open ? (
        <form onSubmit={onSubmit} className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="amount" className={LABEL}>Amount (USD)</label>
              <input id="amount" type="number" step="0.01" min="0.01" required placeholder="42.00"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className={INPUT} />
            </div>
            <div>
              <label htmlFor="paymentMethod" className={LABEL}>Payment method</label>
              <select id="paymentMethod" value={form.paymentMethod}
                onChange={(e) => { if (isPaymentMethod(e.target.value)) setForm({ ...form, paymentMethod: e.target.value }); }}
                className={INPUT}>
                <option value="cc">cc</option>
                <option value="ach">ach</option>
                <option value="crypto">crypto</option>
                <option value="venmo">venmo</option>
              </select>
            </div>
            <div>
              <label htmlFor="nonprofitId" className={LABEL}>Nonprofit ID</label>
              <input id="nonprofitId" type="text" required placeholder="org1"
                value={form.nonprofitId}
                onChange={(e) => setForm({ ...form, nonprofitId: e.target.value })}
                className={INPUT} />
            </div>
            <div>
              <label htmlFor="donorId" className={LABEL}>Donor ID</label>
              <input id="donorId" type="text" required placeholder="donor_42"
                value={form.donorId}
                onChange={(e) => setForm({ ...form, donorId: e.target.value })}
                className={INPUT} />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button type="submit" disabled={isPending}
              className="bg-gray-900 text-white text-sm font-medium px-4 py-2 rounded-md hover:bg-gray-800 disabled:opacity-60">
              {isPending ? "Creating..." : "Create donation"}
            </button>
            {error ? <span className="text-sm text-red-600">{error}</span> : null}
          </div>
        </form>
      ) : null}
    </section>
  );
}
