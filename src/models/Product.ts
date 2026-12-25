import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";
import type { LocalizedText } from "./Category";

export interface IProductColor {
  name: LocalizedText;
  hex: string;
  images?: string[];
}

export interface IProductVariant {
  id: string;
  sku: string;
  color: string;
  colorHex?: string;
  size: string;
  stockQuantity: number;
  soldQuantity: number;
}

export interface IProductCustomOptionChoice {
  id: string;
  label: LocalizedText;
  extraPrice: number;
}

export interface IProductCustomOptionGroup {
  id: string;
  name: LocalizedText;
  required: boolean;
  choices: IProductCustomOptionChoice[];
}

export interface IProduct extends Document {
  name: LocalizedText;
  slug: string;
  description: LocalizedText;
  sku: string;
  price: number;
  discountPrice?: number | null;
  costPrice: number;
  shippingPrice?: number | null;
  images: string[];
  videos: string[];
  category: Types.ObjectId;
  sizes: string[];
  colors: IProductColor[];
  variants: IProductVariant[];
  customOptions: IProductCustomOptionGroup[];
  stockQuantity: number;
  isActive: boolean;
  isArchived: boolean;
  isFeatured: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const LocalizedRequiredSchema = new Schema<LocalizedText>(
  {
    en: { type: String, required: true, trim: true },
    ar: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const ProductColorSchema = new Schema<IProductColor>(
  {
    name: { type: LocalizedRequiredSchema, required: true },
    hex: { type: String, required: true, trim: true },
    images: { type: [String], default: [] },
  },
  { _id: false }
);

const ProductVariantSchema = new Schema<IProductVariant>(
  {
    id: { type: String, required: true, trim: true },
    sku: { type: String, required: true, trim: true, uppercase: true },
    color: { type: String, required: true, trim: true },
    colorHex: { type: String, trim: true, default: "" },
    size: { type: String, required: true, trim: true },
    stockQuantity: { type: Number, required: true, min: 0, default: 0 },
    soldQuantity: { type: Number, required: true, min: 0, default: 0 },
  },
  { _id: false }
);

const ProductCustomOptionChoiceSchema = new Schema<IProductCustomOptionChoice>(
  {
    id: { type: String, required: true, trim: true },
    label: { type: LocalizedRequiredSchema, required: true },
    extraPrice: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const ProductCustomOptionGroupSchema = new Schema<IProductCustomOptionGroup>(
  {
    id: { type: String, required: true, trim: true },
    name: { type: LocalizedRequiredSchema, required: true },
    required: { type: Boolean, default: false },
    choices: { type: [ProductCustomOptionChoiceSchema], default: [] },
  },
  { _id: false }
);

const ProductSchema = new Schema<IProduct>(
  {
    name: {
      type: LocalizedRequiredSchema,
      required: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: LocalizedRequiredSchema,
      required: true,
    },
    sku: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    discountPrice: {
      type: Number,
      default: null,
      min: 0,
    },
    costPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    shippingPrice: {
      type: Number,
      default: null,
      min: 0,
    },
    images: {
      type: [String],
      default: [],
    },
    videos: {
      type: [String],
      default: [],
    },
    category: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
      index: true,
    },
    sizes: {
      type: [String],
      default: [],
    },
    colors: {
      type: [ProductColorSchema],
      default: [],
    },
    variants: {
      type: [ProductVariantSchema],
      default: [],
    },
    customOptions: {
      type: [ProductCustomOptionGroupSchema],
      default: [],
    },
    stockQuantity: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

ProductSchema.index({ isActive: 1, category: 1, price: 1 });
ProductSchema.index({ isActive: 1, stockQuantity: 1 });
ProductSchema.index({ isActive: 1, createdAt: -1 });
ProductSchema.index({ "variants.sku": 1 });
ProductSchema.index({
  "name.en": "text",
  "name.ar": "text",
  "description.en": "text",
  "description.ar": "text",
  sku: "text",
});

export const ProductModel: Model<IProduct> =
  mongoose.models.Product ||
  mongoose.model<IProduct>("Product", ProductSchema);
