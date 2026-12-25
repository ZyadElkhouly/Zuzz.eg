import { z } from "zod";
import { ADMIN_PERMISSIONS } from "@/lib/auth/permissions";

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(6).max(128),
});

export const updateOrderAdminSchema = z.object({
  status: z
    .enum([
      "pending",
      "confirmed",
      "processing",
      "shipped",
      "delivered",
      "cancelled",
      "returned",
    ])
    .optional(),
  paymentStatus: z
    .enum(["unpaid", "paid", "partially_paid", "refunded"])
    .optional(),
  deliveryStatus: z
    .enum(["not_shipped", "in_transit", "delivered", "returned"])
    .optional(),
  shippingCost: z.coerce.number().min(0).optional(),
  discount: z.coerce.number().min(0).optional(),
  adminNotes: z.string().trim().max(2000).optional(),
  historyNote: z.string().trim().max(500).optional(),
  restockReturned: z.boolean().optional(),
});

export const adminProductCustomOptionChoiceSchema = z.object({
  id: z.string().trim().min(1),
  labelEn: z.string().trim().min(1).max(120),
  labelAr: z.string().trim().min(1).max(120),
  extraPrice: z.coerce.number().min(0).default(0),
});

export const adminProductCustomOptionGroupSchema = z.object({
  id: z.string().trim().min(1),
  nameEn: z.string().trim().min(1).max(120),
  nameAr: z.string().trim().min(1).max(120),
  required: z.boolean().default(false),
  choices: z.array(adminProductCustomOptionChoiceSchema).default([]),
});

export const adminProductVariantSchema = z.object({
  id: z.string().trim().min(1),
  sku: z.string().trim().min(1).max(80),
  color: z.string().trim().min(1).max(80),
  colorHex: z.string().trim().max(20).optional().default(""),
  size: z.string().trim().min(1).max(20),
  stockQuantity: z.coerce.number().int().min(0).default(0),
  soldQuantity: z.coerce.number().int().min(0).default(0),
});

export const adminProductSchema = z.object({
  nameEn: z.string().trim().min(2).max(180),
  nameAr: z.string().trim().min(2).max(180),
  descriptionEn: z.string().trim().min(4).max(4000),
  descriptionAr: z.string().trim().min(4).max(4000),
  slug: z
    .string()
    .trim()
    .max(180)
    .refine((v) => v === "" || /^[a-z0-9-]+$/.test(v), {
      message: "Invalid slug format",
    })
    .optional()
    .default(""),
  sku: z.string().trim().max(80).optional().default(""),
  price: z.coerce.number().min(0),
  discountPrice: z.coerce.number().min(0).nullable().optional(),
  costPrice: z.coerce.number().min(0).default(0),
  shippingPrice: z.coerce.number().min(0).nullable().optional(),
  categoryId: z.string().trim().min(1),
  images: z.array(z.string().trim().min(1)).default([]),
  videos: z.array(z.string().trim().min(1)).optional().default([]),
  sizes: z.array(z.string().trim().min(1)).default([]),
  colors: z
    .array(
      z.object({
        nameEn: z.string().trim().min(1),
        nameAr: z.string().trim().min(1),
        hex: z.string().trim().min(4).max(20),
        images: z.array(z.string().trim().min(1)).default([]),
      })
    )
    .default([]),
  variants: z.array(adminProductVariantSchema).default([]),
  customOptions: z.array(adminProductCustomOptionGroupSchema).default([]),
  stockQuantity: z.coerce.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
});

export const bulkProductActionSchema = z.object({
  ids: z.array(z.string().trim().min(1)).min(1),
  action: z.enum(["activate", "deactivate", "archive", "restore"]),
});

export const adminCategorySchema = z.object({
  nameEn: z.string().trim().min(2).max(120),
  nameAr: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/),
  descriptionEn: z.string().trim().max(500).optional().default(""),
  descriptionAr: z.string().trim().max(500).optional().default(""),
  image: z.string().trim().optional(),
  sortOrder: z.coerce.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

export const adminExpenseSchema = z.object({
  title: z.string().trim().min(2).max(160),
  category: z.enum([
    "shipping",
    "marketing",
    "operations",
    "inventory",
    "other",
  ]),
  amount: z.coerce.number().min(0.01),
  date: z.string().optional(),
  notes: z.string().trim().max(1000).optional(),
});

export const adminRefundSchema = z.object({
  orderNumber: z.string().trim().min(3),
  amount: z.coerce.number().min(0.01),
  reason: z.string().trim().min(3).max(500),
  status: z.enum(["pending", "processed"]).default("processed"),
});

export const rolePermissionsSchema = z.object({
  admin: z.array(z.enum(ADMIN_PERMISSIONS)),
  staff: z.array(z.enum(ADMIN_PERMISSIONS)),
});

export const adminInvoiceItemSchema = z.object({
  productId: z.string().optional(),
  sku: z.string().trim().min(1).max(80),
  description: z.string().trim().min(1).max(300),
  quantity: z.coerce.number().int().min(1),
  unitPrice: z.coerce.number().min(0),
});

export const adminInvoiceSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(3)
    .max(120)
    .regex(/^[a-z0-9-]+$/),
  requireToken: z.boolean().default(false),
  customerId: z.string().optional().nullable(),
  customerCode: z.string().trim().max(40).optional().default("CUST-GUEST"),
  customerName: z.string().trim().min(2).max(140),
  customerPhone: z.string().trim().min(4).max(30),
  customerEmail: z.string().trim().max(120).optional().default(""),
  customerAddress: z.string().trim().max(500).optional().default(""),
  city: z.string().trim().min(1).max(80),
  items: z.array(adminInvoiceItemSchema).min(1),
  discount: z.coerce.number().min(0).default(0),
  shippingFee: z.coerce.number().min(0).default(0),
  taxRate: z.coerce.number().min(0).max(100).default(0),
  currency: z.string().trim().min(2).max(10).default("SAR"),
  status: z
    .enum(["unpaid", "partially_paid", "paid", "cancelled"])
    .default("unpaid"),
  publicationStatus: z
    .enum(["draft", "published", "revoked"])
    .default("draft"),
  notes: z.string().trim().max(2000).optional().default(""),
  issuedAt: z.string().optional(),
  design: z.object({
    logoUrl: z.string().trim().max(500).optional().default(""),
    storeName: z.string().trim().min(1).max(120),
    storeContact: z.string().trim().max(300).optional().default(""),
    invoiceTitle: z.string().trim().min(1).max(120),
    accentColor: z.string().trim().min(4).max(20).default("#141413"),
    layout: z.enum(["classic", "modern", "minimal"]).default("modern"),
    footerText: z.string().trim().max(500).optional().default(""),
    paymentInstructions: z.string().trim().max(1000).optional().default(""),
    language: z.enum(["en", "ar"]).default("en"),
  }),
});

export const storeSettingsUpdateSchema = z.object({
  storeNameEn: z.string().trim().min(1).max(120),
  storeNameAr: z.string().trim().min(1).max(120),
  taglineEn: z.string().trim().max(200).default(""),
  taglineAr: z.string().trim().max(200).default(""),
  logoUrl: z.string().trim().max(500).optional().default(""),
  whatsappNumber: z.string().trim().min(5).max(30),
  supportEmail: z.string().trim().email(),
  supportPhone: z.string().trim().min(5).max(30),
  addressEn: z.string().trim().max(300).default(""),
  addressAr: z.string().trim().max(300).default(""),
  currency: z.string().trim().min(2).max(10),
  currencySymbolEn: z.string().trim().min(1).max(10),
  currencySymbolAr: z.string().trim().min(1).max(10),
  timezone: z.string().trim().min(2).max(60),
  invoicePrefix: z.string().trim().min(1).max(12),
  customerCodePrefix: z.string().trim().min(1).max(12),
  defaultShippingFee: z.coerce.number().min(0),
  freeShippingThreshold: z.coerce.number().min(0),
  defaultInvoiceLanguage: z.enum(["en", "ar"]),
  taxEnabled: z.boolean(),
  taxRate: z.coerce.number().min(0).max(100),
  taxLabelEn: z.string().trim().max(60).default("VAT"),
  taxLabelAr: z.string().trim().max(60).default("ضريبة القيمة المضافة"),
  instagramUrl: z.string().trim().max(300).optional().default(""),
  facebookUrl: z.string().trim().max(300).optional().default(""),
  tiktokUrl: z.string().trim().max(300).optional().default(""),
  whatsappUrl: z.string().trim().max(300).optional().default(""),
  youtubeUrl: z.string().trim().max(300).optional().default(""),
});

export const adminInventoryAdjustSchema = z.object({
  productId: z.string().trim().min(1),
  variantId: z.string().trim().optional().default(""),
  color: z.string().trim().optional().default(""),
  size: z.string().trim().optional().default(""),
  mode: z.enum(["set", "increase", "decrease"]),
  quantity: z.coerce.number().int().min(0),
  reason: z.string().trim().min(2).max(500),
});

export const adminUserUpdateSchema = z
  .object({
    email: z.string().trim().email().optional(),
    password: z.string().min(6).max(128).optional(),
  })
  .refine((data) => data.email !== undefined || data.password !== undefined, {
    message: "At least email or password must be provided",
  });
