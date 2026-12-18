export const VEHICLE_TYPES = [
  "Sedan",
  "SUV",
  "MUV / MPV",
  "Hatchback",
  "Luxury Car",
  "Tempo Traveller",
  "Mini Bus",
  "Bus",
  "Vintage Car",
  "Other",
] as const;

export type SupportedVehicleType = (typeof VEHICLE_TYPES)[number];

/**
 * Mirrors the database generated column expression:
 * upper(regexp_replace(trim(registration_number), '[^A-Za-z0-9]', '', 'g'))
 * Used for UI preview and validation only — never passed in INSERT/UPDATE payloads.
 */
export function normalizeRegistrationPreview(raw: string): string {
  return raw.trim().replace(/[^A-Za-z0-9]/g, "").toUpperCase();
}
