import mongoose, { Schema, type Document, type Model } from "mongoose";

export type ExpenseCategory =
  | "shipping"
  | "marketing"
  | "operations"
  | "inventory"
  | "other";

export interface IExpense extends Document {
  title: string;
  category: ExpenseCategory;
  amount: number;
  date: Date;
  notes?: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

const ExpenseSchema = new Schema<IExpense>(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    category: {
      type: String,
      enum: ["shipping", "marketing", "operations", "inventory", "other"],
      default: "operations",
      index: true,
    },
    amount: { type: Number, required: true, min: 0 },
    date: { type: Date, default: Date.now, index: true },
    notes: { type: String, trim: true, maxlength: 1000 },
    createdBy: { type: String, required: true },
  },
  {
    timestamps: true,
  }
);

export const ExpenseModel: Model<IExpense> =
  mongoose.models.Expense || mongoose.model<IExpense>("Expense", ExpenseSchema);
