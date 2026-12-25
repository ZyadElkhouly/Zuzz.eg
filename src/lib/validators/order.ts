import { z } from "zod";

const phoneRegex = /^[+]?[\d\s\-()]{7,20}$/;

export const orderItemSelectedOptionInputSchema = z.object({
  groupId: z.string().trim().min(1),
  choiceId: z.string().trim().min(1),
});

export const orderItemInputSchema = z.object({
  productId: z.string().trim().min(1, "validation.productRequired"),
  variantId: z.string().trim().optional(),
  size: z.string().trim().min(1, "validation.sizeRequired").max(30),
  color: z.string().trim().min(1, "validation.colorRequired").max(60),
  selectedOptions: z.array(orderItemSelectedOptionInputSchema).optional().default([]),
  quantity: z
    .number()
    .int("validation.invalidQuantity")
    .min(1, "validation.minQuantity")
    .max(50, "validation.maxQuantity"),
});

export const createOrderSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "validation.fullNameMin")
    .max(140, "validation.fullNameMax"),
  phone: z
    .string()
    .trim()
    .regex(phoneRegex, "validation.phoneInvalid"),
  whatsapp: z
    .string()
    .trim()
    .optional()
    .refine((val) => !val || phoneRegex.test(val), {
      message: "validation.whatsappInvalid",
    }),
  city: z
    .string()
    .trim()
    .min(2, "validation.cityMin")
    .max(80, "validation.cityMax"),
  address: z
    .string()
    .trim()
    .min(6, "validation.addressMin")
    .max(500, "validation.addressMax"),
  notes: z
    .string()
    .trim()
    .max(1000, "validation.notesMax")
    .optional(),
  locale: z.enum(["en", "ar"]).default("en"),
  idempotencyKey: z.string().trim().max(120).optional(),
  items: z
    .array(orderItemInputSchema)
    .min(1, "validation.emptyCart")
    .max(50, "validation.tooManyItems"),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
