import { z } from "zod";

export const PaymentMethodSchema = z.enum(["cc", "ach", "crypto", "venmo"]);
export const DonationStatusSchema = z.enum([
  "new",
  "pending",
  "success",
  "failure",
]);

export const CreateDonationSchema = z.object({
  uuid: z.string().uuid(),
  amount: z.number().int().positive(),
  currency: z.literal("USD"),
  paymentMethod: PaymentMethodSchema,
  nonprofitId: z.string().min(1),
  donorId: z.string().min(1),
  status: DonationStatusSchema,
  createdAt: z.string().datetime(),
});

export const UpdateStatusSchema = z.object({
  status: DonationStatusSchema,
});

export type PaymentMethod = z.infer<typeof PaymentMethodSchema>;
export type DonationStatus = z.infer<typeof DonationStatusSchema>;
export type CreateDonation = z.infer<typeof CreateDonationSchema>;
export type UpdateStatus = z.infer<typeof UpdateStatusSchema>;

export function isDonationStatus(value: unknown): value is DonationStatus {
  return (
    value === "new" ||
    value === "pending" ||
    value === "success" ||
    value === "failure"
  );
}
