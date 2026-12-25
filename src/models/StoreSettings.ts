import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { LocalizedText } from "./Category";

export interface IStoreSettings extends Document {
  key: string;
  storeName: LocalizedText;
  tagline: LocalizedText;
  logoUrl?: string;
  currency: string;
  currencySymbol: LocalizedText;
  timezone: string;
  invoicePrefix: string;
  customerCodePrefix: string;
  defaultShippingFee: number;
  freeShippingThreshold: number;
  defaultInvoiceLanguage: "en" | "ar";
  taxEnabled: boolean;
  taxRate: number;
  taxLabel: LocalizedText;
  whatsappNumber: string;
  supportEmail: string;
  supportPhone: string;
  address: LocalizedText;
  instagramUrl?: string;
  facebookUrl?: string;
  tiktokUrl?: string;
  whatsappUrl?: string;
  youtubeUrl?: string;
  isMaintenanceMode: boolean;
  rolePermissions?: Record<string, string[]>;
  createdAt: Date;
  updatedAt: Date;
}

const StoreSettingsSchema = new Schema<IStoreSettings>(
  {
    key: {
      type: String,
      default: "default",
      unique: true,
    },
    storeName: {
      en: { type: String, required: true, default: "ATELIER" },
      ar: { type: String, required: true, default: "أتيليه" },
    },
    tagline: {
      en: {
        type: String,
        required: true,
        default: "Contemporary Tailoring & Everyday Essentials",
      },
      ar: {
        type: String,
        required: true,
        default: "تصاميم عصرية وأساسيات أنيقة لكل يوم",
      },
    },
    logoUrl: {
      type: String,
      default: "",
      trim: true,
    },
    currency: {
      type: String,
      default: "SAR",
    },
    currencySymbol: {
      en: { type: String, default: "SAR" },
      ar: { type: String, default: "ر.س" },
    },
    timezone: {
      type: String,
      default: "Asia/Riyadh",
    },
    invoicePrefix: {
      type: String,
      default: "INV",
      trim: true,
    },
    customerCodePrefix: {
      type: String,
      default: "CUST",
      trim: true,
    },
    defaultShippingFee: {
      type: Number,
      default: 25,
      min: 0,
    },
    freeShippingThreshold: {
      type: Number,
      default: 350,
      min: 0,
    },
    defaultInvoiceLanguage: {
      type: String,
      enum: ["en", "ar"],
      default: "en",
    },
    taxEnabled: {
      type: Boolean,
      default: false,
    },
    taxRate: {
      type: Number,
      default: 15,
      min: 0,
      max: 100,
    },
    taxLabel: {
      en: { type: String, default: "VAT" },
      ar: { type: String, default: "ضريبة القيمة المضافة" },
    },
    whatsappNumber: {
      type: String,
      default: "+966500000000",
    },
    supportEmail: {
      type: String,
      default: "care@atelier-store.com",
    },
    supportPhone: {
      type: String,
      default: "+966 50 000 0000",
    },
    address: {
      en: { type: String, default: "Olaya District, Riyadh, Saudi Arabia" },
      ar: { type: String, default: "حي العليا، الرياض، المملكة العربية السعودية" },
    },
    instagramUrl: {
      type: String,
      default: "https://instagram.com",
    },
    facebookUrl: {
      type: String,
      default: "",
      trim: true,
    },
    tiktokUrl: {
      type: String,
      default: "",
      trim: true,
    },
    whatsappUrl: {
      type: String,
      default: "",
      trim: true,
    },
    youtubeUrl: {
      type: String,
      default: "",
      trim: true,
    },
    isMaintenanceMode: {
      type: Boolean,
      default: false,
    },
    rolePermissions: {
      type: Schema.Types.Mixed,
      default: undefined,
    },
  },
  {
    timestamps: true,
  }
);

export const StoreSettingsModel: Model<IStoreSettings> =
  mongoose.models.StoreSettings ||
  mongoose.model<IStoreSettings>("StoreSettings", StoreSettingsSchema);
