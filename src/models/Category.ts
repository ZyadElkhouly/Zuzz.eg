import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface LocalizedText {
  en: string;
  ar: string;
}

export interface ICategory extends Document {
  name: LocalizedText;
  slug: string;
  description: LocalizedText;
  image?: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const LocalizedTextSchema = new Schema<LocalizedText>(
  {
    en: { type: String, required: true, trim: true },
    ar: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const CategorySchema = new Schema<ICategory>(
  {
    name: {
      type: LocalizedTextSchema,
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
      type: LocalizedTextSchema,
      default: { en: "", ar: "" },
    },
    image: {
      type: String,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

CategorySchema.index({ isActive: 1, sortOrder: 1 });

export const CategoryModel: Model<ICategory> =
  mongoose.models.Category ||
  mongoose.model<ICategory>("Category", CategorySchema);
