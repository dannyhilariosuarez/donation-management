import type { DonationStatus } from "./schemas";

export const VALID_TRANSITIONS: Record<DonationStatus, DonationStatus[]> = {
  new: ["pending"],
  pending: ["success", "failure"],
  success: [],
  failure: [],
};

export function canTransition(
  from: DonationStatus,
  to: DonationStatus,
): boolean {
  return VALID_TRANSITIONS[from].includes(to);
}

export function nextStatuses(current: DonationStatus): DonationStatus[] {
  return VALID_TRANSITIONS[current];
}
