import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface ICustomer extends Document {
  customerCode: string;
  fullName: string;
  phone: string;
  whatsapp?: string;
  email?: string;
  city: string;
  address: string;
  notes?: string;
  totalOrders: number;
  totalSpent: number;
  lastOrderAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const CustomerSchema = new Schema<ICustomer>(
  {
    customerCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    phone: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 30,
    },
    whatsapp: {
      type: String,
      trim: true,
      maxlength: 30,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    address: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    totalOrders: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalSpent: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastOrderAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

CustomerSchema.index({ fullName: "text", phone: "text", customerCode: "text" });
CustomerSchema.index({ totalSpent: -1 });

export const CustomerModel: Model<ICustomer> =
  mongoose.models.Customer ||
  mongoose.model<ICustomer>("Customer", CustomerSchema);
