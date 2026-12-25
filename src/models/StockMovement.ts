import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";
import type { LocalizedText } from "./Category";

export type StockMovementType =
  | "adjustment"
  | "order_deduction"
  | "order_cancellation"
  | "order_return";

export interface IStockMovement extends Document {
  product: Types.ObjectId;
  productName: LocalizedText;
  variantId?: string;
  sku: string;
  color: string;
  size: string;
  type: StockMovementType;
  previousQuantity: number;
  newQuantity: number;
  delta: number;
  reason: string;
  adminUser?: string;
  orderNumber?: string;
  createdAt: Date;
  updatedAt: Date;
}

const StockMovementSchema = new Schema<IStockMovement>(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true,
    },
    productName: {
      en: { type: String, required: true },
      ar: { type: String, required: true },
    },
    variantId: {
      type: String,
      trim: true,
      default: "",
    },
    sku: {
      type: String,
      required: true,
      trim: true,
    },
    color: {
      type: String,
      required: true,
      trim: true,
    },
    size: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: [
        "adjustment",
        "order_deduction",
        "order_cancellation",
        "order_return",
      ],
      required: true,
      index: true,
    },
    previousQuantity: {
      type: Number,
      required: true,
      min: 0,
    },
    newQuantity: {
      type: Number,
      required: true,
      min: 0,
    },
    delta: {
      type: Number,
      required: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    adminUser: {
      type: String,
      trim: true,
      default: "",
    },
    orderNumber: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

StockMovementSchema.index({ createdAt: -1 });

export const StockMovementModel: Model<IStockMovement> =
  mongoose.models.StockMovement ||
  mongoose.model<IStockMovement>("StockMovement", StockMovementSchema);
