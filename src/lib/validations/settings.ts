import { z } from "zod";

const phoneRegex = /^[+]?[\d\s\-()]{7,20}$/;

export const profileFormSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name must be 100 characters or fewer"),
  phone: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || phoneRegex.test(val),
      "Please enter a valid phone number (7–20 digits, spaces, +, -, or parentheses)"
    ),
});

export type ProfileFormValues = z.infer<typeof profileFormSchema>;

export const lotNameFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Lot name must be at least 2 characters")
    .max(120, "Lot name must be 120 characters or fewer"),
});

export type LotNameFormValues = z.infer<typeof lotNameFormSchema>;
