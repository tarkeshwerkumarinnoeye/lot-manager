import { z } from "zod";

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const createLotSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Lot name must be at least 2 characters")
    .max(120, "Lot name must be 120 characters or fewer"),
});

export type CreateLotFormValues = z.infer<typeof createLotSchema>;

export const joinLotSchema = z.object({
  lotId: z
    .string()
    .trim()
    .min(1, "Lot ID is required")
    .regex(
      uuidRegex,
      "Please enter a valid Lot ID (ask the lot manager to copy it from their lot page)"
    ),
});

export type JoinLotFormValues = z.infer<typeof joinLotSchema>;
