import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";
import type { LocalizedText } from "./Category";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "returned";

export type PaymentStatus = "unpaid" | "paid" | "partially_paid" | "refunded";
export type DeliveryStatus =
  | "not_shipped"
  | "in_transit"
  | "delivered"
  | "returned";

export type OrderPaymentMethod = "whatsapp" | "cod";

export interface IOrderGuestInfo {
  fullName: string;
  phone: string;
  whatsapp?: string;
  city: string;
  address: string;
  notes?: string;
}

export interface IOrderItemSelectedOption {
  groupId: string;
  groupName: string;
  choiceId: string;
  choiceLabel: string;
  extraPrice: number;
}

export interface IOrderItem {
  product: Types.ObjectId;
  variantId?: string;
  sku: string;
  slug: string;
  name: LocalizedText;
  image?: string;
  size: string;
  color: string;
  selectedOptions?: IOrderItemSelectedOption[];
  unitPrice: number;
  unitCost: number;
  quantity: number;
  lineTotal: number;
}

export interface IOrderHistoryEntry {
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  deliveryStatus: DeliveryStatus;
  note?: string;
  updatedBy: string;
  updatedAt: Date;
}

export interface IOrder extends Document {
  orderNumber: string;
  customer?: Types.ObjectId | null;
  customerCode: string;
  user?: Types.ObjectId | null;
  guestInfo: IOrderGuestInfo;
  items: IOrderItem[];
  subtotal: number;
  discount: number;
  shippingFee: number;
  shippingCost: number;
  total: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  deliveryStatus: DeliveryStatus;
  paymentMethod: OrderPaymentMethod;
  adminNotes?: string;
  stockRestored?: boolean;
  idempotencyKey?: string;
  history: IOrderHistoryEntry[];
  whatsappPrepared: boolean;
  whatsappMessagePreview: string;
  locale: "en" | "ar";
  createdAt: Date;
  updatedAt: Date;
}

const OrderGuestInfoSchema = new Schema<IOrderGuestInfo>(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 140 },
    phone: { type: String, required: true, trim: true, maxlength: 30 },
    whatsapp: { type: String, trim: true, maxlength: 30 },
    city: { type: String, required: true, trim: true, maxlength: 80 },
    address: { type: String, required: true, trim: true, maxlength: 500 },
    notes: { type: String, trim: true, maxlength: 1000 },
  },
  { _id: false }
);

const OrderItemSelectedOptionSchema =
  new Schema<IOrderItemSelectedOption>(
    {
      groupId: { type: String, required: true },
      groupName: { type: String, required: true },
      choiceId: { type: String, required: true },
      choiceLabel: { type: String, required: true },
      extraPrice: { type: Number, default: 0, min: 0 },
    },
    { _id: false }
  );

const OrderItemSchema = new Schema<IOrderItem>(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    variantId: { type: String, trim: true, default: "" },
    sku: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true },
    name: {
      en: { type: String, required: true },
      ar: { type: String, required: true },
    },
    image: { type: String },
    size: { type: String, required: true, trim: true },
    color: { type: String, required: true, trim: true },
    selectedOptions: { type: [OrderItemSelectedOptionSchema], default: [] },
    unitPrice: { type: Number, required: true, min: 0 },
    unitCost: { type: Number, default: 0, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const OrderHistorySchema = new Schema<IOrderHistoryEntry>(
  {
    status: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
        "returned",
      ],
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ["unpaid", "paid", "partially_paid", "refunded"],
      required: true,
    },
    deliveryStatus: {
      type: String,
      enum: ["not_shipped", "in_transit", "delivered", "returned"],
      required: true,
    },
    note: { type: String, trim: true },
    updatedBy: { type: String, required: true },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const OrderSchema = new Schema<IOrder>(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    customer: {
      type: Schema.Types.ObjectId,
      ref: "Customer",
      default: null,
      index: true,
    },
    customerCode: {
      type: String,
      default: "CUST-GUEST",
      index: true,
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    guestInfo: {
      type: OrderGuestInfoSchema,
      required: true,
    },
    items: {
      type: [OrderItemSchema],
      required: true,
      validate: {
        validator: (v: IOrderItem[]) => Array.isArray(v) && v.length > 0,
        message: "Order must contain at least one item",
      },
    },
    subtotal: { type: Number, required: true, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    shippingFee: { type: Number, required: true, min: 0, default: 0 },
    shippingCost: { type: Number, default: 0, min: 0 },
    total: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
        "returned",
      ],
      default: "pending",
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ["unpaid", "paid", "partially_paid", "refunded"],
      default: "unpaid",
      index: true,
    },
    deliveryStatus: {
      type: String,
      enum: ["not_shipped", "in_transit", "delivered", "returned"],
      default: "not_shipped",
      index: true,
    },
    paymentMethod: {
      type: String,
      enum: ["whatsapp", "cod"],
      default: "whatsapp",
    },
    adminNotes: {
      type: String,
      default: "",
      maxlength: 2000,
    },
    stockRestored: {
      type: Boolean,
      default: false,
    },
    idempotencyKey: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    history: {
      type: [OrderHistorySchema],
      default: [],
    },
    whatsappPrepared: {
      type: Boolean,
      default: true,
    },
    whatsappMessagePreview: {
      type: String,
      default: "",
    },
    locale: {
      type: String,
      enum: ["en", "ar"],
      default: "en",
    },
  },
  {
    timestamps: true,
  }
);

OrderSchema.index({ createdAt: -1 });
OrderSchema.index({ "guestInfo.phone": 1 });

export const OrderModel: Model<IOrder> =
  mongoose.models.Order || mongoose.model<IOrder>("Order", OrderSchema);
