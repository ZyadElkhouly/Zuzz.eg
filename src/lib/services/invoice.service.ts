import "server-only";
import crypto from "crypto";
import { connectToDatabase } from "@/lib/db/mongodb";
import {
  AuditLogModel,
  InvoiceModel,
  StoreSettingsModel,
  getNextSequence,
  type IInvoice,
} from "@/models";
import { ensureSeeded, getStoreSettings } from "@/lib/services/store.service";
import type {
  adminInvoiceSchema,
  storeSettingsUpdateSchema,
} from "@/lib/validators/admin";
import type { z } from "zod";

export interface InvoiceDTO {
  id: string;
  invoiceNumber: string;
  slug: string;
  publicToken?: string;
  requireToken: boolean;
  customerId?: string | null;
  customerCode: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  customerAddress?: string;
  city: string;
  items: Array<{
    productId?: string;
    sku: string;
    description: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }>;
  subtotal: number;
  discount: number;
  shippingFee: number;
  taxRate: number;
  taxAmount: number;
  total: number;
  currency: string;
  status: string;
  publicationStatus: string;
  isArchived: boolean;
  notes?: string;
  design: {
    logoUrl?: string;
    storeName: string;
    storeContact: string;
    invoiceTitle: string;
    accentColor: string;
    layout: "classic" | "modern" | "minimal";
    footerText: string;
    paymentInstructions: string;
    language: "en" | "ar";
  };
  history: Array<{
    action: string;
    summary: string;
    updatedBy: string;
    updatedAt: string;
  }>;
  issuedAt: string;
  publishedAt?: string | null;
  createdAt: string;
}

function mapInvoice(doc: IInvoice): InvoiceDTO {
  return {
    id: doc._id.toString(),
    invoiceNumber: doc.invoiceNumber,
    slug: doc.slug,
    publicToken: doc.publicToken,
    requireToken: Boolean(doc.requireToken),
    customerId: doc.customer ? doc.customer.toString() : null,
    customerCode: doc.customerCode || "CUST-GUEST",
    customerName: doc.customerName,
    customerPhone: doc.customerPhone,
    customerEmail: doc.customerEmail,
    customerAddress: doc.customerAddress,
    city: doc.city,
    items: doc.items.map((i) => ({
      productId: i.productId,
      sku: i.sku,
      description: i.description,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
      lineTotal: i.lineTotal,
    })),
    subtotal: doc.subtotal,
    discount: doc.discount,
    shippingFee: doc.shippingFee,
    taxRate: doc.taxRate ?? 0,
    taxAmount: doc.taxAmount ?? 0,
    total: doc.total,
    currency: doc.currency,
    status: doc.status,
    publicationStatus: doc.publicationStatus || "draft",
    isArchived: Boolean(doc.isArchived),
    notes: doc.notes,
    design: {
      logoUrl: doc.design?.logoUrl || "",
      storeName: doc.design?.storeName || "ATELIER",
      storeContact: doc.design?.storeContact || "",
      invoiceTitle: doc.design?.invoiceTitle || "INVOICE",
      accentColor: doc.design?.accentColor || "#141413",
      layout: doc.design?.layout || "modern",
      footerText: doc.design?.footerText || "",
      paymentInstructions: doc.design?.paymentInstructions || "",
      language: doc.design?.language || "en",
    },
    history: (doc.history || []).map((h) => ({
      action: h.action,
      summary: h.summary,
      updatedBy: h.updatedBy,
      updatedAt: new Date(h.updatedAt).toISOString(),
    })),
    issuedAt: doc.issuedAt.toISOString(),
    publishedAt: doc.publishedAt ? doc.publishedAt.toISOString() : null,
    createdAt: doc.createdAt.toISOString(),
  };
}

function computeTotals(
  items: Array<{ quantity: number; unitPrice: number }>,
  discount: number,
  shippingFee: number,
  taxRate: number
) {
  const computedItems = items.map((i) => ({
    ...i,
    lineTotal: Math.round(i.quantity * i.unitPrice * 100) / 100,
  }));
  const subtotal = computedItems.reduce((s, i) => s + i.lineTotal, 0);
  const taxableBase = Math.max(0, subtotal - discount);
  const taxAmount = Math.round(taxableBase * (taxRate / 100) * 100) / 100;
  const total = Math.max(0, taxableBase + shippingFee + taxAmount);
  return { computedItems, subtotal, taxAmount, total };
}

export async function recordAuditLog(params: {
  action: string;
  entityType: "invoice" | "order" | "product" | "settings" | "permissions";
  entityId: string;
  actorName: string;
  actorRole: string;
  details: string;
}) {
  await AuditLogModel.create(params);
}

export async function listAdminInvoices(params: {
  q?: string;
  paymentStatus?: string;
  publicationStatus?: string;
  from?: string;
  to?: string;
  includeArchived?: boolean;
  page?: number;
  limit?: number;
}) {
  await ensureSeeded();
  await connectToDatabase();

  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(50, Math.max(1, params.limit ?? 15));
  const query: Record<string, unknown> = {};

  if (!params.includeArchived) {
    query.isArchived = { $ne: true };
  }
  if (params.paymentStatus && params.paymentStatus !== "all") {
    query.status = params.paymentStatus;
  }
  if (params.publicationStatus && params.publicationStatus !== "all") {
    query.publicationStatus = params.publicationStatus;
  }
  if (params.q && params.q.trim()) {
    const escaped = params.q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    query.$or = [
      { invoiceNumber: regex },
      { slug: regex },
      { customerName: regex },
      { customerPhone: regex },
      { customerCode: regex },
    ];
  }
  if (params.from || params.to) {
    const dateCond: Record<string, Date> = {};
    if (params.from) {
      const d = new Date(params.from);
      if (!Number.isNaN(d.getTime())) {
        d.setHours(0, 0, 0, 0);
        dateCond.$gte = d;
      }
    }
    if (params.to) {
      const d = new Date(params.to);
      if (!Number.isNaN(d.getTime())) {
        d.setHours(23, 59, 59, 999);
        dateCond.$lte = d;
      }
    }
    if (Object.keys(dateCond).length > 0) {
      query.issuedAt = dateCond;
    }
  }

  const [docs, total] = await Promise.all([
    InvoiceModel.find(query)
      .sort({ issuedAt: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .exec(),
    InvoiceModel.countDocuments(query),
  ]);

  return {
    items: docs.map(mapInvoice),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function createAdminInvoice(
  input: z.infer<typeof adminInvoiceSchema>,
  actor: { name: string; role: string }
): Promise<InvoiceDTO> {
  await ensureSeeded();
  await connectToDatabase();

  const existingSlug = await InvoiceModel.findOne({
    slug: input.slug.toLowerCase(),
  }).lean();
  if (existingSlug) {
    throw new Error("SLUG_TAKEN");
  }

  const settings = await getStoreSettings();
  const seq = await getNextSequence("invoice");
  const year = new Date().getFullYear();
  const prefix = settings.invoicePrefix || "INV";
  const invoiceNumber = `${prefix}-${year}-${String(seq).padStart(5, "0")}`;

  const { computedItems, subtotal, taxAmount, total } = computeTotals(
    input.items,
    input.discount,
    input.shippingFee,
    input.taxRate
  );

  const publicToken = input.requireToken
    ? crypto.randomBytes(16).toString("hex")
    : undefined;

  const doc = await InvoiceModel.create({
    invoiceNumber,
    slug: input.slug.toLowerCase(),
    publicToken,
    requireToken: input.requireToken,
    customer: input.customerId || null,
    customerCode: input.customerCode || "CUST-GUEST",
    customerName: input.customerName,
    customerPhone: input.customerPhone,
    customerEmail: input.customerEmail || "",
    customerAddress: input.customerAddress || "",
    city: input.city,
    items: input.items.map((item, idx) => ({
      ...item,
      lineTotal: computedItems[idx].lineTotal,
    })),
    subtotal,
    discount: input.discount,
    shippingFee: input.shippingFee,
    taxRate: input.taxRate,
    taxAmount,
    total,
    currency: input.currency,
    status: input.status,
    publicationStatus: input.publicationStatus,
    notes: input.notes || "",
    design: input.design,
    issuedAt: input.issuedAt ? new Date(input.issuedAt) : new Date(),
    publishedAt: input.publicationStatus === "published" ? new Date() : null,
    history: [
      {
        action: "created",
        summary: `Invoice ${invoiceNumber} created (${input.publicationStatus})`,
        updatedBy: actor.name,
        updatedAt: new Date(),
      },
    ],
  });

  await recordAuditLog({
    action: "invoice.create",
    entityType: "invoice",
    entityId: doc.invoiceNumber,
    actorName: actor.name,
    actorRole: actor.role,
    details: `Created invoice ${doc.invoiceNumber} (slug: ${doc.slug})`,
  });

  return mapInvoice(doc);
}

export async function updateAdminInvoice(
  id: string,
  input: z.infer<typeof adminInvoiceSchema>,
  actor: { name: string; role: string }
): Promise<InvoiceDTO | null> {
  await connectToDatabase();
  const doc = await InvoiceModel.findById(id).exec();
  if (!doc) return null;

  const nextSlug = input.slug.toLowerCase();
  if (nextSlug !== doc.slug) {
    const slugConflict = await InvoiceModel.findOne({
      slug: nextSlug,
      _id: { $ne: doc._id },
    }).lean();
    if (slugConflict) {
      throw new Error("SLUG_TAKEN");
    }
  }

  const { computedItems, subtotal, taxAmount, total } = computeTotals(
    input.items,
    input.discount,
    input.shippingFee,
    input.taxRate
  );

  doc.slug = nextSlug;
  doc.requireToken = input.requireToken;
  if (input.requireToken && !doc.publicToken) {
    doc.publicToken = crypto.randomBytes(16).toString("hex");
  }
  doc.customer = input.customerId ? (input.customerId as unknown as typeof doc.customer) : null;
  doc.customerCode = input.customerCode || doc.customerCode;
  doc.customerName = input.customerName;
  doc.customerPhone = input.customerPhone;
  doc.customerEmail = input.customerEmail || "";
  doc.customerAddress = input.customerAddress || "";
  doc.city = input.city;
  doc.items = input.items.map((item, idx) => ({
    ...item,
    lineTotal: computedItems[idx].lineTotal,
  }));
  doc.subtotal = subtotal;
  doc.discount = input.discount;
  doc.shippingFee = input.shippingFee;
  doc.taxRate = input.taxRate;
  doc.taxAmount = taxAmount;
  doc.total = total;
  doc.currency = input.currency;
  doc.status = input.status;
  doc.publicationStatus = input.publicationStatus;
  if (input.publicationStatus === "published" && !doc.publishedAt) {
    doc.publishedAt = new Date();
  }
  doc.notes = input.notes || "";
  doc.design = input.design;

  doc.history.push({
    action: "updated",
    summary: `Updated invoice (status: ${input.status}, publication: ${input.publicationStatus})`,
    updatedBy: actor.name,
    updatedAt: new Date(),
  });

  await doc.save();

  await recordAuditLog({
    action: "invoice.update",
    entityType: "invoice",
    entityId: doc.invoiceNumber,
    actorName: actor.name,
    actorRole: actor.role,
    details: `Updated invoice ${doc.invoiceNumber}`,
  });

  return mapInvoice(doc);
}

export async function changeInvoicePublication(
  id: string,
  publicationStatus: "draft" | "published" | "revoked",
  actor: { name: string; role: string }
): Promise<InvoiceDTO | null> {
  await connectToDatabase();
  const doc = await InvoiceModel.findById(id).exec();
  if (!doc) return null;

  doc.publicationStatus = publicationStatus;
  if (publicationStatus === "published") {
    doc.publishedAt = new Date();
  }
  doc.history.push({
    action: `publication_${publicationStatus}`,
    summary: `Publication status changed to ${publicationStatus}`,
    updatedBy: actor.name,
    updatedAt: new Date(),
  });

  await doc.save();

  await recordAuditLog({
    action: `invoice.${publicationStatus}`,
    entityType: "invoice",
    entityId: doc.invoiceNumber,
    actorName: actor.name,
    actorRole: actor.role,
    details: `Invoice ${doc.invoiceNumber} marked as ${publicationStatus}`,
  });

  return mapInvoice(doc);
}

export async function archiveOrDeleteInvoice(
  id: string,
  hardDelete: boolean,
  actor: { name: string; role: string }
) {
  await connectToDatabase();
  if (hardDelete) {
    const deleted = await InvoiceModel.findByIdAndDelete(id).exec();
    if (deleted) {
      await recordAuditLog({
        action: "invoice.delete",
        entityType: "invoice",
        entityId: deleted.invoiceNumber,
        actorName: actor.name,
        actorRole: actor.role,
        details: `Deleted invoice ${deleted.invoiceNumber}`,
      });
    }
    return deleted;
  }

  const archived = await InvoiceModel.findByIdAndUpdate(
    id,
    {
      $set: { isArchived: true, publicationStatus: "revoked" },
      $push: {
        history: {
          action: "archived",
          summary: "Invoice archived",
          updatedBy: actor.name,
          updatedAt: new Date(),
        },
      },
    },
    { returnDocument: "after" }
  ).exec();

  if (archived) {
    await recordAuditLog({
      action: "invoice.archive",
      entityType: "invoice",
      entityId: archived.invoiceNumber,
      actorName: actor.name,
      actorRole: actor.role,
      details: `Archived invoice ${archived.invoiceNumber}`,
    });
  }
  return archived;
}

export async function getPublicInvoiceBySlug(
  slug: string,
  token?: string
): Promise<InvoiceDTO | null> {
  await ensureSeeded();
  await connectToDatabase();

  const doc = await InvoiceModel.findOne({
    slug: slug.toLowerCase(),
    publicationStatus: "published",
    isArchived: { $ne: true },
  }).exec();

  if (!doc) return null;

  if (doc.requireToken) {
    if (!token || !doc.publicToken || token !== doc.publicToken) {
      return null;
    }
  }

  return mapInvoice(doc);
}

export async function updateStoreSettingsConfig(
  input: z.infer<typeof storeSettingsUpdateSchema>,
  actor: { name: string; role: string }
) {
  await ensureSeeded();
  await connectToDatabase();

  await StoreSettingsModel.updateOne(
    { key: "default" },
    {
      $set: {
        storeName: { en: input.storeNameEn, ar: input.storeNameAr },
        tagline: { en: input.taglineEn, ar: input.taglineAr },
        logoUrl: input.logoUrl || "",
        whatsappNumber: input.whatsappNumber,
        supportEmail: input.supportEmail,
        supportPhone: input.supportPhone,
        address: { en: input.addressEn, ar: input.addressAr },
        currency: input.currency,
        currencySymbol: {
          en: input.currencySymbolEn,
          ar: input.currencySymbolAr,
        },
        timezone: input.timezone,
        invoicePrefix: input.invoicePrefix.toUpperCase(),
        customerCodePrefix: input.customerCodePrefix.toUpperCase(),
        defaultShippingFee: input.defaultShippingFee,
        freeShippingThreshold: input.freeShippingThreshold,
        defaultInvoiceLanguage: input.defaultInvoiceLanguage,
        taxEnabled: input.taxEnabled,
        taxRate: input.taxRate,
        taxLabel: { en: input.taxLabelEn, ar: input.taxLabelAr },
        instagramUrl: input.instagramUrl || "",
        facebookUrl: input.facebookUrl || "",
        tiktokUrl: input.tiktokUrl || "",
        whatsappUrl: input.whatsappUrl || "",
        youtubeUrl: input.youtubeUrl || "",
      },
    }
  ).exec();

  await recordAuditLog({
    action: "settings.update",
    entityType: "settings",
    entityId: "default",
    actorName: actor.name,
    actorRole: actor.role,
    details: "Updated store & invoice settings",
  });

  return getStoreSettings();
}
