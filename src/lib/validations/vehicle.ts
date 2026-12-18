import { z } from "zod";
import {
  normalizeRegistrationPreview,
  VEHICLE_TYPES,
} from "@/lib/constants/vehicle-types";

const registrationFormatRegex = /^[A-Za-z0-9\s-]+$/;

export const vehicleFormSchema = z.object({
  registration_number: z
    .string()
    .trim()
    .min(3, "Registration number must be at least 3 characters")
    .max(24, "Registration number must be 24 characters or fewer")
    .regex(
      registrationFormatRegex,
      "Use only letters, numbers, spaces, or hyphens"
    )
    .refine(
      (val) => normalizeRegistrationPreview(val).length >= 3,
      "Registration number must contain at least 3 letters or digits"
    ),
  vehicle_type: z
    .string()
    .trim()
    .min(2, "Please select a vehicle type")
    .max(60, "Vehicle type is too long")
    .refine(
      (val) => (VEHICLE_TYPES as readonly string[]).includes(val),
      "Please choose a supported vehicle type"
    ),
  make: z.string().trim().max(60, "Make must be 60 characters or fewer"),
  model: z.string().trim().max(60, "Model must be 60 characters or fewer"),
  color: z.string().trim().max(40, "Color must be 40 characters or fewer"),
  seat_count: z
    .string()
    .trim()
    .refine((val) => {
      if (val === "") return true;
      if (!/^\d+$/.test(val)) return false;
      const n = Number(val);
      return Number.isInteger(n) && n >= 1 && n <= 100;
    }, "Seat count must be a positive whole number between 1 and 100"),
  notes: z.string().trim().max(500, "Notes must be 500 characters or fewer"),
});

export type VehicleFormValues = z.infer<typeof vehicleFormSchema>;
