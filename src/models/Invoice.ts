import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export type InvoicePaymentStatus =
  | "unpaid"
  | "partially_paid"
  | "paid"
  | "cancelled";

export type InvoicePublicationStatus = "draft" | "published" | "revoked";
export type InvoiceLayout = "classic" | "modern" | "minimal";

export interface IInvoiceItem {
  productId?: string;
  sku: string;
  description: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface IInvoiceDesign {
  logoUrl?: string;
  storeName: string;
  storeContact: string;
  invoiceTitle: string;
  accentColor: string;
  layout: InvoiceLayout;
  footerText: string;
  paymentInstructions: string;
  language: "en" | "ar";
}

export interface IInvoiceHistoryEntry {
  action: string;
  summary: string;
  updatedBy: string;
  updatedAt: Date;
}

export interface IInvoice extends Document {
  invoiceNumber: string;
  slug: string;
  publicToken?: string;
  requireToken: boolean;
  order?: Types.ObjectId | null;
  customer?: Types.ObjectId | null;
  customerCode: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  customerAddress?: string;
  city: string;
  items: IInvoiceItem[];
  subtotal: number;
  discount: number;
  shippingFee: number;
  taxRate: number;
  taxAmount: number;
  total: number;
  currency: string;
  status: InvoicePaymentStatus;
  publicationStatus: InvoicePublicationStatus;
  isArchived: boolean;
  notes?: string;
  design: IInvoiceDesign;
  history: IInvoiceHistoryEntry[];
  issuedAt: Date;
  publishedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const InvoiceItemSchema = new Schema<IInvoiceItem>(
  {
    productId: { type: String },
    sku: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const InvoiceDesignSchema = new Schema<IInvoiceDesign>(
  {
    logoUrl: { type: String, default: "" },
    storeName: { type: String, default: "ATELIER" },
    storeContact: { type: String, default: "" },
    invoiceTitle: { type: String, default: "INVOICE" },
    accentColor: { type: String, default: "#141413" },
    layout: {
      type: String,
      enum: ["classic", "modern", "minimal"],
      default: "modern",
    },
    footerText: { type: String, default: "Thank you for your business." },
    paymentInstructions: { type: String, default: "" },
    language: { type: String, enum: ["en", "ar"], default: "en" },
  },
  { _id: false }
);

const InvoiceHistorySchema = new Schema<IInvoiceHistoryEntry>(
  {
    action: { type: String, required: true },
    summary: { type: String, required: true },
    updatedBy: { type: String, required: true },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const InvoiceSchema = new Schema<IInvoice>(
  {
    invoiceNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    publicToken: {
      type: String,
      trim: true,
    },
    requireToken: {
      type: Boolean,
      default: false,
    },
    order: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      default: null,
      index: true,
    },
    customer: {
      type: Schema.Types.ObjectId,
      ref: "Customer",
      default: null,
      index: true,
    },
    customerCode: { type: String, default: "CUST-GUEST", trim: true },
    customerName: { type: String, required: true, trim: true },
    customerPhone: { type: String, required: true, trim: true },
    customerEmail: { type: String, trim: true },
    customerAddress: { type: String, trim: true },
    city: { type: String, required: true, trim: true },
    items: { type: [InvoiceItemSchema], required: true },
    subtotal: { type: Number, required: true, min: 0 },
    discount: { type: Number, required: true, min: 0, default: 0 },
    shippingFee: { type: Number, required: true, min: 0, default: 0 },
    taxRate: { type: Number, required: true, min: 0, default: 0 },
    taxAmount: { type: Number, required: true, min: 0, default: 0 },
    total: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "SAR", trim: true },
    status: {
      type: String,
      enum: ["unpaid", "partially_paid", "paid", "cancelled"],
      default: "unpaid",
      index: true,
    },
    publicationStatus: {
      type: String,
      enum: ["draft", "published", "revoked"],
      default: "draft",
      index: true,
    },
    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },
    notes: { type: String, default: "", maxlength: 2000 },
    design: {
      type: InvoiceDesignSchema,
      default: () => ({}),
    },
    history: {
      type: [InvoiceHistorySchema],
      default: [],
    },
    issuedAt: { type: Date, default: Date.now },
    publishedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
  }
);

InvoiceSchema.index({ issuedAt: -1 });
InvoiceSchema.index({ customerName: "text", invoiceNumber: "text", slug: "text" });

export const InvoiceModel: Model<IInvoice> =
  mongoose.models.Invoice || mongoose.model<IInvoice>("Invoice", InvoiceSchema);
