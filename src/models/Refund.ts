import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export type RefundStatus = "pending" | "processed";

export interface IRefund extends Document {
  order: Types.ObjectId;
  orderNumber: string;
  customerName: string;
  amount: number;
  reason: string;
  status: RefundStatus;
  refundedAt: Date;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

const RefundSchema = new Schema<IRefund>(
  {
    order: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      index: true,
    },
    orderNumber: { type: String, required: true, trim: true },
    customerName: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
    reason: { type: String, required: true, trim: true, maxlength: 500 },
    status: {
      type: String,
      enum: ["pending", "processed"],
      default: "processed",
      index: true,
    },
    refundedAt: { type: Date, default: Date.now, index: true },
    createdBy: { type: String, required: true },
  },
  {
    timestamps: true,
  }
);

export const RefundModel: Model<IRefund> =
  mongoose.models.Refund || mongoose.model<IRefund>("Refund", RefundSchema);
