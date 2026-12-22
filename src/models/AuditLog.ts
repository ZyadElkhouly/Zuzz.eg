import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IAuditLog extends Document {
  action: string;
  entityType: "invoice" | "order" | "product" | "settings" | "permissions";
  entityId: string;
  actorName: string;
  actorRole: string;
  details: string;
  createdAt: Date;
}

const AuditLogSchema = new Schema<IAuditLog>(
  {
    action: { type: String, required: true, index: true },
    entityType: {
      type: String,
      enum: ["invoice", "order", "product", "settings", "permissions"],
      required: true,
      index: true,
    },
    entityId: { type: String, required: true, index: true },
    actorName: { type: String, required: true },
    actorRole: { type: String, required: true },
    details: { type: String, default: "" },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

AuditLogSchema.index({ createdAt: -1 });

export const AuditLogModel: Model<IAuditLog> =
  mongoose.models.AuditLog ||
  mongoose.model<IAuditLog>("AuditLog", AuditLogSchema);
