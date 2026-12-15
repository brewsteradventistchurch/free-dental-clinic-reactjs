import type { ProviderAvailabilityBlock } from "../../schedule/types";

export type AvailabilityRow = {
  availabilityId: string;
  providerId: string;
  date: string;
  blockIndex: number;
  startMinutes: number;
  endMinutes: number;
};

export type AvailabilityDraft = {
  date: string;
  startMinutes: number;
  endMinutes: number;
};

export type AvailabilityChange = Partial<ProviderAvailabilityBlock>;