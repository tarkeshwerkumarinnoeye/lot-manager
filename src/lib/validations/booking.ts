import { z } from "zod";

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;
const phoneRegex = /^[+]?[\d\s\-()]{7,20}$/;

const optionalPhoneField = z
  .string()
  .trim()
  .refine(
    (val) => val === "" || phoneRegex.test(val),
    "Please enter a valid phone number"
  );

export const lotBookingSchema = z
  .object({
    startDate: z
      .string()
      .regex(isoDateRegex, "Please choose a valid start date"),
    endDate: z.string().regex(isoDateRegex, "Please choose a valid end date"),
    vehicleIds: z
      .array(z.string().uuid())
      .min(1, "Select at least one available vehicle"),
    customerName: z
      .string()
      .trim()
      .min(2, "Customer name is required (at least 2 characters)")
      .max(120, "Customer name must be 120 characters or fewer"),
    customerPhone: z
      .string()
      .trim()
      .min(7, "Customer phone number is required")
      .max(20, "Phone number is too long")
      .regex(phoneRegex, "Please enter a valid phone number"),
    notes: z.string().trim().max(500, "Notes must be 500 characters or fewer"),
  })
  .refine((data) => data.endDate >= data.startDate, {
    message: "End date must not precede start date",
    path: ["endDate"],
  });

export type LotBookingFormValues = z.infer<typeof lotBookingSchema>;

export const independentBookingSchema = z
  .object({
    vehicleId: z.string().uuid("Please select a vehicle"),
    startDate: z
      .string()
      .regex(isoDateRegex, "Please choose a valid start date"),
    endDate: z.string().regex(isoDateRegex, "Please choose a valid end date"),
    customerName: z
      .string()
      .trim()
      .min(2, "Customer name is required (at least 2 characters)")
      .max(120, "Customer name must be 120 characters or fewer"),
    customerPhone: optionalPhoneField,
    notes: z.string().trim().max(500, "Notes must be 500 characters or fewer"),
  })
  .refine((data) => data.endDate >= data.startDate, {
    message: "End date must not precede start date",
    path: ["endDate"],
  });

export type IndependentBookingFormValues = z.infer<
  typeof independentBookingSchema
>;

export const ownerBlockSchema = z
  .object({
    startDate: z
      .string()
      .regex(isoDateRegex, "Please choose a valid start date"),
    endDate: z.string().regex(isoDateRegex, "Please choose a valid end date"),
    notes: z.string().trim().max(500, "Notes must be 500 characters or fewer"),
  })
  .refine((data) => data.endDate >= data.startDate, {
    message: "End date must not precede start date",
    path: ["endDate"],
  });

export type OwnerBlockFormValues = z.infer<typeof ownerBlockSchema>;
