import "server-only";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import {
  CategoryModel,
  CustomerModel,
  ExpenseModel,
  InvoiceModel,
  OrderModel,
  ProductModel,
  RefundModel,
  StockMovementModel,
  StoreSettingsModel,
  UserModel,
  getNextSequence,
} from "@/models";
import { ensureSeeded } from "@/lib/services/store.service";
import { hashPassword } from "@/lib/auth/session";
import {
  resolveRolePermissions,
  type RolePermissionMatrix,
} from "@/lib/auth/permissions";
import type {
  adminCategorySchema,
  adminExpenseSchema,
  adminProductSchema,
  adminRefundSchema,
  updateOrderAdminSchema,
} from "@/lib/validators/admin";
import type { z } from "zod";

export type DateRangePreset = "today" | "7d" | "30d" | "month" | "custom";

export function getDateRangeBounds(
  range: DateRangePreset = "30d",
  fromStr?: string,
  toStr?: string
): { start: Date; end: Date } {
  const now = new Date();
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);

  const start = new Date(now);
  start.setHours(0, 0, 0, 0);

  if (range === "today") {
    return { start, end };
  }
  if (range === "7d") {
    start.setDate(start.getDate() - 6);
    return { start, end };
  }
  if (range === "month") {
    start.setDate(1);
    return { start, end };
  }
  if (range === "custom" && fromStr && toStr) {
    const parsedFrom = new Date(fromStr);
    const parsedTo = new Date(toStr);
    if (!Number.isNaN(parsedFrom.getTime()) && !Number.isNaN(parsedTo.getTime())) {
      parsedFrom.setHours(0, 0, 0, 0);
      parsedTo.setHours(23, 59, 59, 999);
      return { start: parsedFrom, end: parsedTo };
    }
  }

  start.setDate(start.getDate() - 29);
  return { start, end };
}

export async function getAdminOverviewAnalytics(
  range: DateRangePreset = "30d",
  from?: string,
  to?: string
) {
  await ensureSeeded();
  await connectToDatabase();
  const { start, end } = getDateRangeBounds(range, from, to);

  const [orders, expenses, refunds, totalCustomers, totalProducts, lowStockDocs] =
    await Promise.all([
      OrderModel.find({
        createdAt: { $gte: start, $lte: end },
      })
        .sort({ createdAt: -1 })
        .lean(),
      ExpenseModel.find({
        date: { $gte: start, $lte: end },
      }).lean(),
      RefundModel.find({
        refundedAt: { $gte: start, $lte: end },
        status: "processed",
      }).lean(),
      CustomerModel.countDocuments(),
      ProductModel.countDocuments({ isArchived: { $ne: true } }),
      ProductModel.find({
        isArchived: { $ne: true },
        stockQuantity: { $lte: 10 },
      })
        .sort({ stockQuantity: 1 })
        .limit(8)
        .lean(),
    ]);

  let grossRevenue = 0;
  let collectedRevenue = 0;
  let outstandingPayments = 0;
  let pendingOrders = 0;
  let completedOrders = 0;
  let cancelledOrders = 0;
  let activeOrdersCount = 0;
  let collectedProductCosts = 0;
  let orderShippingCosts = 0;

  const statusCounts: Record<string, number> = {
    pending: 0,
    confirmed: 0,
    processing: 0,
    shipped: 0,
    delivered: 0,
    cancelled: 0,
    returned: 0,
  };

  const dailyMap = new Map<
    string,
    { date: string; grossRevenue: number; collectedRevenue: number; orders: number }
  >();
  const productSalesMap = new Map<
    string,
    {
      productId: string;
      sku: string;
      name: { en: string; ar: string };
      unitsSold: number;
      revenue: number;
    }
  >();

  for (const order of orders) {
    statusCounts[order.status] = (statusCounts[order.status] ?? 0) + 1;
    if (order.status === "pending") pendingOrders += 1;
    if (order.status === "delivered") completedOrders += 1;
    if (order.status === "cancelled") cancelledOrders += 1;

    const isVoid =
      order.status === "cancelled" || order.status === "returned";
    const dayKey = new Date(order.createdAt).toISOString().slice(0, 10);
    const dayBucket = dailyMap.get(dayKey) ?? {
      date: dayKey,
      grossRevenue: 0,
      collectedRevenue: 0,
      orders: 0,
    };
    dayBucket.orders += 1;

    if (!isVoid) {
      activeOrdersCount += 1;
      grossRevenue += order.total;
      orderShippingCosts += order.shippingCost ?? 0;
      dayBucket.grossRevenue += order.total;

      if (order.paymentStatus === "paid") {
        collectedRevenue += order.total;
        dayBucket.collectedRevenue += order.total;
        for (const item of order.items) {
          collectedProductCosts += (item.unitCost ?? 0) * item.quantity;
        }
      } else if (
        order.paymentStatus === "unpaid" ||
        order.paymentStatus === "partially_paid"
      ) {
        outstandingPayments += order.total;
      }

      for (const item of order.items) {
        const pid = item.product.toString();
        const existing = productSalesMap.get(pid) ?? {
          productId: pid,
          sku: item.sku,
          name: item.name,
          unitsSold: 0,
          revenue: 0,
        };
        existing.unitsSold += item.quantity;
        existing.revenue += item.lineTotal;
        productSalesMap.set(pid, existing);
      }
    }

    dailyMap.set(dayKey, dayBucket);
  }

  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const totalRefunds = refunds.reduce((sum, r) => sum + r.amount, 0);
  const grossProfit = collectedRevenue - collectedProductCosts;
  const netProfit =
    grossProfit - orderShippingCosts - totalExpenses - totalRefunds;
  const averageOrderValue =
    activeOrdersCount > 0 ? grossRevenue / activeOrdersCount : 0;

  const revenueSeries = Array.from(dailyMap.values()).sort((a, b) =>
    a.date.localeCompare(b.date)
  );
  const bestSellingProducts = Array.from(productSalesMap.values())
    .sort((a, b) => b.unitsSold - a.unitsSold)
    .slice(0, 5);

  return {
    range,
    start: start.toISOString(),
    end: end.toISOString(),
    metrics: {
      grossRevenue,
      collectedRevenue,
      outstandingPayments,
      totalOrders: orders.length,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      totalCustomers,
      totalProducts,
      averageOrderValue,
      productCosts: collectedProductCosts,
      shippingCosts: orderShippingCosts,
      totalExpenses,
      totalRefunds,
      grossProfit,
      netProfit,
    },
    ordersByStatus: statusCounts,
    revenueSeries,
    recentOrders: orders.slice(0, 6).map((o) => ({
      orderNumber: o.orderNumber,
      customerCode: o.customerCode,
      customerName: o.guestInfo.fullName,
      phone: o.guestInfo.phone,
      total: o.total,
      status: o.status,
      paymentStatus: o.paymentStatus,
      createdAt: o.createdAt.toISOString(),
    })),
    bestSellingProducts,
    lowStockProducts: lowStockDocs.map((p) => ({
      id: p._id.toString(),
      sku: p.sku,
      slug: p.slug,
      name: p.name,
      stockQuantity: p.stockQuantity,
      price: p.price,
    })),
  };
}

export async function listAdminOrders(params: {
  q?: string;
  status?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}) {
  await ensureSeeded();
  await connectToDatabase();

  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(50, Math.max(1, params.limit ?? 15));
  const query: Record<string, unknown> = {};

  if (params.status && params.status !== "all") {
    query.status = params.status;
  }

  if (params.q && params.q.trim()) {
    const escaped = params.q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    query.$or = [
      { orderNumber: regex },
      { customerCode: regex },
      { "guestInfo.fullName": regex },
      { "guestInfo.phone": regex },
    ];
  }

  if (params.from || params.to) {
    const dateCond: Record<string, Date> = {};
    if (params.from) {
      const d = new Date(params.from);
      if (!Number.isNaN(d.getTime())) {
        d.setHours(0, 0, 0, 0);
        dateCond.$gte = d;
      }
    }
    if (params.to) {
      const d = new Date(params.to);
      if (!Number.isNaN(d.getTime())) {
        d.setHours(23, 59, 59, 999);
        dateCond.$lte = d;
      }
    }
    if (Object.keys(dateCond).length > 0) {
      query.createdAt = dateCond;
    }
  }

  const [docs, total] = await Promise.all([
    OrderModel.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    OrderModel.countDocuments(query),
  ]);

  return {
    items: docs.map((o) => ({
      id: o._id.toString(),
      orderNumber: o.orderNumber,
      customerCode: o.customerCode,
      guestInfo: o.guestInfo,
      items: o.items.map((i) => ({
        productId: i.product.toString(),
        sku: i.sku,
        slug: i.slug,
        name: i.name,
        image: i.image,
        size: i.size,
        color: i.color,
        unitPrice: i.unitPrice,
        unitCost: i.unitCost ?? 0,
        quantity: i.quantity,
        lineTotal: i.lineTotal,
      })),
      subtotal: o.subtotal,
      discount: o.discount ?? 0,
      shippingFee: o.shippingFee,
      shippingCost: o.shippingCost ?? 0,
      total: o.total,
      status: o.status,
      paymentStatus: o.paymentStatus ?? "unpaid",
      deliveryStatus: o.deliveryStatus ?? "not_shipped",
      adminNotes: o.adminNotes ?? "",
      history: (o.history ?? []).map((h) => ({
        status: h.status,
        paymentStatus: h.paymentStatus,
        deliveryStatus: h.deliveryStatus,
        note: h.note,
        updatedBy: h.updatedBy,
        updatedAt: new Date(h.updatedAt).toISOString(),
      })),
      createdAt: o.createdAt.toISOString(),
    })),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function updateAdminOrder(
  orderNumber: string,
  input: z.infer<typeof updateOrderAdminSchema>,
  actorName: string
) {
  await connectToDatabase();
  const order = await OrderModel.findOne({ orderNumber }).exec();
  if (!order) return null;

  const prevPaymentStatus = order.paymentStatus;
  const prevStatus = order.status;

  if (input.status) order.status = input.status;
  if (input.paymentStatus) order.paymentStatus = input.paymentStatus;
  if (input.deliveryStatus) order.deliveryStatus = input.deliveryStatus;
  if (typeof input.shippingCost === "number") {
    order.shippingCost = input.shippingCost;
  }
  if (typeof input.discount === "number") {
    order.discount = input.discount;
    order.total = Math.max(0, order.subtotal - order.discount + order.shippingFee);
  }
  if (typeof input.adminNotes === "string") {
    order.adminNotes = input.adminNotes;
  }

  const shouldRestoreOnCancel =
    input.status === "cancelled" &&
    prevStatus !== "cancelled" &&
    !order.stockRestored;

  const shouldRestoreOnReturn =
    input.status === "returned" &&
    input.restockReturned === true &&
    !order.stockRestored;

  if (shouldRestoreOnCancel || shouldRestoreOnReturn) {
    const movementType = shouldRestoreOnCancel
      ? "order_cancellation"
      : "order_return";
    const movementReason = shouldRestoreOnCancel
      ? `Order ${order.orderNumber} cancelled`
      : `Order ${order.orderNumber} returned & restocked`;

    for (const item of order.items) {
      const prodDoc = await ProductModel.findById(item.product).lean();
      if (!prodDoc) continue;

      if (prodDoc.variants && prodDoc.variants.length > 0) {
        const matchedVariant = prodDoc.variants.find(
          (v) =>
            (item.variantId && v.id === item.variantId) ||
            (v.size === item.size &&
              v.color.toLowerCase() === item.color.toLowerCase())
        );

        if (matchedVariant) {
          await ProductModel.updateOne(
            { _id: item.product, "variants.id": matchedVariant.id },
            {
              $inc: {
                "variants.$.stockQuantity": item.quantity,
                "variants.$.soldQuantity": -Math.min(
                  matchedVariant.soldQuantity || 0,
                  item.quantity
                ),
                stockQuantity: item.quantity,
              },
            }
          );

          await StockMovementModel.create({
            product: prodDoc._id,
            productName: prodDoc.name,
            variantId: matchedVariant.id,
            sku: matchedVariant.sku,
            color: item.color,
            size: item.size,
            type: movementType,
            previousQuantity: matchedVariant.stockQuantity,
            newQuantity: matchedVariant.stockQuantity + item.quantity,
            delta: item.quantity,
            reason: movementReason,
            adminUser: actorName,
            orderNumber: order.orderNumber,
          });
          continue;
        }
      }

      await ProductModel.updateOne(
        { _id: item.product },
        { $inc: { stockQuantity: item.quantity } }
      );

      await StockMovementModel.create({
        product: prodDoc._id,
        productName: prodDoc.name,
        variantId: "",
        sku: item.sku,
        color: item.color,
        size: item.size,
        type: movementType,
        previousQuantity: prodDoc.stockQuantity,
        newQuantity: prodDoc.stockQuantity + item.quantity,
        delta: item.quantity,
        reason: movementReason,
        adminUser: actorName,
        orderNumber: order.orderNumber,
      });
    }

    order.stockRestored = true;
  }

  order.history.push({
    status: order.status,
    paymentStatus: order.paymentStatus,
    deliveryStatus: order.deliveryStatus,
    note: input.historyNote || "Order updated by admin",
    updatedBy: actorName,
    updatedAt: new Date(),
  });

  await order.save();

  // Sync Invoice status
  const invoiceStatus =
    order.paymentStatus === "paid"
      ? "paid"
      : order.status === "cancelled"
        ? "void"
        : "unpaid";
  await InvoiceModel.updateOne(
    { order: order._id },
    {
      $set: {
        status: invoiceStatus,
        discount: order.discount,
        total: order.total,
      },
    }
  );

  // Sync customer totalSpent when payment transitions to/from paid
  if (order.customer && prevPaymentStatus !== order.paymentStatus) {
    if (order.paymentStatus === "paid" && prevPaymentStatus !== "paid") {
      await CustomerModel.updateOne(
        { _id: order.customer },
        { $inc: { totalSpent: order.total } }
      );
    } else if (prevPaymentStatus === "paid" && order.paymentStatus !== "paid") {
      await CustomerModel.updateOne(
        { _id: order.customer },
        { $inc: { totalSpent: -order.total } }
      );
    }
  }

  return order;
}

export async function listAdminProducts(params: {
  q?: string;
  category?: string;
  status?: string;
  page?: number;
  limit?: number;
}) {
  await ensureSeeded();
  await connectToDatabase();

  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(50, Math.max(1, params.limit ?? 15));
  const query: Record<string, unknown> = {};

  if (params.status === "archived") {
    query.isArchived = true;
  } else {
    query.isArchived = { $ne: true };
    if (params.status === "active") query.isActive = true;
    if (params.status === "inactive") query.isActive = false;
  }

  if (params.category && params.category !== "all") {
    const cat = await CategoryModel.findOne({ slug: params.category }).lean();
    if (cat) query.category = cat._id;
  }

  if (params.q && params.q.trim()) {
    const escaped = params.q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    query.$or = [
      { "name.en": regex },
      { "name.ar": regex },
      { sku: regex },
      { slug: regex },
    ];
  }

  const [docs, total] = await Promise.all([
    ProductModel.find(query)
      .populate("category")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    ProductModel.countDocuments(query),
  ]);

  return {
    items: docs.map((p) => ({
      id: p._id.toString(),
      name: p.name,
      slug: p.slug,
      description: p.description,
      sku: p.sku,
      price: p.price,
      discountPrice: p.discountPrice ?? null,
      costPrice: p.costPrice ?? 0,
      shippingPrice: p.shippingPrice ?? null,
      images: p.images,
      videos: p.videos || [],
      categoryId:
        p.category && typeof p.category === "object" && "_id" in p.category
          ? (p.category._id as mongoose.Types.ObjectId).toString()
          : "",
      categoryName:
        p.category && typeof p.category === "object" && "name" in p.category
          ? (p.category as { name: { en: string; ar: string } }).name
          : { en: "", ar: "" },
      sizes: p.sizes,
      colors: p.colors.map((c) => ({
        name: c.name,
        hex: c.hex,
        images: c.images || [],
      })),
      variants: (p.variants || []).map((v) => ({
        id: v.id,
        sku: v.sku,
        color: v.color,
        colorHex: v.colorHex || "",
        size: v.size,
        stockQuantity: v.stockQuantity ?? 0,
        soldQuantity: v.soldQuantity ?? 0,
      })),
      customOptions: (p.customOptions || []).map((g) => ({
        id: g.id,
        name: g.name,
        required: Boolean(g.required),
        choices: (g.choices || []).map((ch) => ({
          id: ch.id,
          label: ch.label,
          extraPrice: ch.extraPrice ?? 0,
        })),
      })),
      stockQuantity: p.stockQuantity,
      isActive: p.isActive,
      isArchived: p.isArchived ?? false,
      isFeatured: p.isFeatured,
      createdAt: p.createdAt.toISOString(),
    })),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

function slugifyEnglishName(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || `product-${Date.now()}`;
}

async function resolveUniqueProductSlug(
  rawSlug: string | undefined,
  nameEn: string,
  excludeId?: string
): Promise<string> {
  const base =
    rawSlug && rawSlug.trim()
      ? slugifyEnglishName(rawSlug)
      : slugifyEnglishName(nameEn);

  let candidate = base;
  let counter = 1;
  while (
    await ProductModel.exists({
      slug: candidate,
      ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    })
  ) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }
  return candidate;
}

async function resolveUniqueProductSku(
  rawSku: string | undefined
): Promise<string> {
  if (rawSku && rawSku.trim()) {
    return rawSku.trim().toUpperCase();
  }
  let seq = await getNextSequence("product_sku");
  let candidate = `ATL-PRD-${String(seq).padStart(5, "0")}`;
  while (await ProductModel.exists({ sku: candidate })) {
    seq = await getNextSequence("product_sku");
    candidate = `ATL-PRD-${String(seq).padStart(5, "0")}`;
  }
  return candidate;
}

export async function createAdminProduct(
  input: z.infer<typeof adminProductSchema>
) {
  await connectToDatabase();
  const slug = await resolveUniqueProductSlug(input.slug, input.nameEn);
  const sku = await resolveUniqueProductSku(input.sku);

  const variants = (input.variants || []).map((v) => ({
    id: v.id,
    sku: v.sku.toUpperCase(),
    color: v.color,
    colorHex: v.colorHex || "",
    size: v.size,
    stockQuantity: v.stockQuantity,
    soldQuantity: v.soldQuantity ?? 0,
  }));
  const computedStock =
    variants.length > 0
      ? variants.reduce((sum, v) => sum + v.stockQuantity, 0)
      : input.stockQuantity;
  const computedSizes =
    input.sizes.length > 0
      ? input.sizes
      : Array.from(new Set(variants.map((v) => v.size)));

  const doc = await ProductModel.create({
    name: { en: input.nameEn, ar: input.nameAr },
    description: { en: input.descriptionEn, ar: input.descriptionAr },
    slug,
    sku,
    price: input.price,
    discountPrice: input.discountPrice ?? null,
    costPrice: input.costPrice,
    shippingPrice: input.shippingPrice ?? null,
    category: input.categoryId,
    images: input.images,
    videos: input.videos || [],
    sizes: computedSizes,
    colors: input.colors.map((c) => ({
      name: { en: c.nameEn, ar: c.nameAr },
      hex: c.hex,
      images: c.images || [],
    })),
    variants,
    customOptions: (input.customOptions || []).map((g) => ({
      id: g.id,
      name: { en: g.nameEn, ar: g.nameAr },
      required: g.required,
      choices: g.choices.map((ch) => ({
        id: ch.id,
        label: { en: ch.labelEn, ar: ch.labelAr },
        extraPrice: ch.extraPrice,
      })),
    })),
    stockQuantity: computedStock,
    isActive: input.isActive,
    isArchived: false,
    isFeatured: input.isFeatured,
  });
  return doc;
}

export async function updateAdminProduct(
  id: string,
  input: z.infer<typeof adminProductSchema>
) {
  await connectToDatabase();
  const existing = await ProductModel.findById(id).lean();
  if (!existing) return null;

  const slug = await resolveUniqueProductSlug(input.slug, input.nameEn, id);
  const sku =
    input.sku && input.sku.trim()
      ? input.sku.trim().toUpperCase()
      : existing.sku;

  const variants = (input.variants || []).map((v) => ({
    id: v.id,
    sku: v.sku.toUpperCase(),
    color: v.color,
    colorHex: v.colorHex || "",
    size: v.size,
    stockQuantity: v.stockQuantity,
    soldQuantity: v.soldQuantity ?? 0,
  }));
  const computedStock =
    variants.length > 0
      ? variants.reduce((sum, v) => sum + v.stockQuantity, 0)
      : input.stockQuantity;
  const computedSizes =
    input.sizes.length > 0
      ? input.sizes
      : Array.from(new Set(variants.map((v) => v.size)));

  return ProductModel.findByIdAndUpdate(
    id,
    {
      $set: {
        name: { en: input.nameEn, ar: input.nameAr },
        description: { en: input.descriptionEn, ar: input.descriptionAr },
        slug,
        sku,
        price: input.price,
        discountPrice: input.discountPrice ?? null,
        costPrice: input.costPrice,
        shippingPrice: input.shippingPrice ?? null,
        category: input.categoryId,
        images: input.images,
        videos: input.videos || [],
        sizes: computedSizes,
        colors: input.colors.map((c) => ({
          name: { en: c.nameEn, ar: c.nameAr },
          hex: c.hex,
          images: c.images || [],
        })),
        variants,
        customOptions: (input.customOptions || []).map((g) => ({
          id: g.id,
          name: { en: g.nameEn, ar: g.nameAr },
          required: g.required,
          choices: g.choices.map((ch) => ({
            id: ch.id,
            label: { en: ch.labelEn, ar: ch.labelAr },
            extraPrice: ch.extraPrice,
          })),
        })),
        stockQuantity: computedStock,
        isActive: input.isActive,
        isFeatured: input.isFeatured,
      },
    },
    { new: true }
  ).exec();
}

export async function deleteOrArchiveProduct(id: string, hardDelete = false) {
  await connectToDatabase();
  if (hardDelete) {
    return ProductModel.findByIdAndDelete(id).exec();
  }
  return ProductModel.findByIdAndUpdate(
    id,
    { $set: { isArchived: true, isActive: false } },
    { new: true }
  ).exec();
}

export async function bulkUpdateProducts(
  ids: string[],
  action: "activate" | "deactivate" | "archive" | "restore"
) {
  await connectToDatabase();
  const update =
    action === "activate"
      ? { isActive: true, isArchived: false }
      : action === "deactivate"
        ? { isActive: false }
        : action === "archive"
          ? { isArchived: true, isActive: false }
          : { isArchived: false, isActive: true };

  return ProductModel.updateMany({ _id: { $in: ids } }, { $set: update }).exec();
}

export async function listAdminCategories() {
  await ensureSeeded();
  await connectToDatabase();
  const cats = await CategoryModel.find().sort({ sortOrder: 1 }).lean();
  return cats.map((c) => ({
    id: c._id.toString(),
    name: c.name,
    slug: c.slug,
    description: c.description,
    image: c.image,
    sortOrder: c.sortOrder,
    isActive: c.isActive,
  }));
}

export async function createAdminCategory(
  input: z.infer<typeof adminCategorySchema>
) {
  await connectToDatabase();
  return CategoryModel.create({
    name: { en: input.nameEn, ar: input.nameAr },
    slug: input.slug.toLowerCase(),
    description: {
      en: input.descriptionEn ?? "",
      ar: input.descriptionAr ?? "",
    },
    image: input.image,
    sortOrder: input.sortOrder,
    isActive: input.isActive,
  });
}

export async function deleteAdminCategory(id: string) {
  await connectToDatabase();
  return CategoryModel.findByIdAndDelete(id).exec();
}

export async function listAdminCustomers(params: {
  q?: string;
  page?: number;
  limit?: number;
}) {
  await ensureSeeded();
  await connectToDatabase();
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(50, Math.max(1, params.limit ?? 15));

  const query: Record<string, unknown> = {};
  if (params.q && params.q.trim()) {
    const escaped = params.q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    query.$or = [
      { fullName: regex },
      { phone: regex },
      { customerCode: regex },
      { city: regex },
    ];
  }

  const [docs, total] = await Promise.all([
    CustomerModel.find(query)
      .sort({ lastOrderAt: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    CustomerModel.countDocuments(query),
  ]);

  return {
    items: docs.map((c) => ({
      id: c._id.toString(),
      customerCode: c.customerCode,
      fullName: c.fullName,
      phone: c.phone,
      whatsapp: c.whatsapp,
      email: c.email,
      city: c.city,
      address: c.address,
      totalOrders: c.totalOrders,
      totalSpent: c.totalSpent,
      lastOrderAt: c.lastOrderAt?.toISOString() ?? null,
      createdAt: c.createdAt.toISOString(),
    })),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getAdminCustomerById(id: string) {
  await connectToDatabase();
  const customer = await CustomerModel.findById(id).lean();
  if (!customer) return null;

  const orders = await OrderModel.find({
    $or: [{ customer: customer._id }, { "guestInfo.phone": customer.phone }],
  })
    .sort({ createdAt: -1 })
    .lean();

  return {
    customer: {
      id: customer._id.toString(),
      customerCode: customer.customerCode,
      fullName: customer.fullName,
      phone: customer.phone,
      whatsapp: customer.whatsapp,
      email: customer.email,
      city: customer.city,
      address: customer.address,
      notes: customer.notes,
      totalOrders: customer.totalOrders,
      totalSpent: customer.totalSpent,
      lastOrderAt: customer.lastOrderAt?.toISOString() ?? null,
      createdAt: customer.createdAt.toISOString(),
    },
    orders: orders.map((o) => ({
      orderNumber: o.orderNumber,
      total: o.total,
      status: o.status,
      paymentStatus: o.paymentStatus,
      deliveryStatus: o.deliveryStatus,
      createdAt: o.createdAt.toISOString(),
    })),
  };
}

export async function getFinancialReport(
  range: DateRangePreset = "30d",
  from?: string,
  to?: string
) {
  await ensureSeeded();
  await connectToDatabase();
  const { start, end } = getDateRangeBounds(range, from, to);

  const [orders, expenses, refunds] = await Promise.all([
    OrderModel.find({ createdAt: { $gte: start, $lte: end } }).lean(),
    ExpenseModel.find({ date: { $gte: start, $lte: end } })
      .sort({ date: -1 })
      .lean(),
    RefundModel.find({ refundedAt: { $gte: start, $lte: end } })
      .sort({ refundedAt: -1 })
      .lean(),
  ]);

  let totalSales = 0;
  let collectedPayments = 0;
  let outstandingPayments = 0;
  let discounts = 0;
  let shippingCosts = 0;
  let productCosts = 0;

  for (const order of orders) {
    const isVoid =
      order.status === "cancelled" || order.status === "returned";
    if (isVoid) continue;

    totalSales += order.total;
    discounts += order.discount ?? 0;
    shippingCosts += order.shippingCost ?? 0;

    if (order.paymentStatus === "paid") {
      collectedPayments += order.total;
      for (const item of order.items) {
        productCosts += (item.unitCost ?? 0) * item.quantity;
      }
    } else if (
      order.paymentStatus === "unpaid" ||
      order.paymentStatus === "partially_paid"
    ) {
      outstandingPayments += order.total;
    }
  }

  const processedRefunds = refunds
    .filter((r) => r.status === "processed")
    .reduce((sum, r) => sum + r.amount, 0);
  const additionalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const shippingExpenses = expenses
    .filter((e) => e.category === "shipping")
    .reduce((sum, e) => sum + e.amount, 0);

  const grossProfit = collectedPayments - productCosts;
  const netProfit =
    grossProfit - shippingCosts - additionalExpenses - processedRefunds;

  return {
    summary: {
      totalSales,
      collectedPayments,
      outstandingPayments,
      refunds: processedRefunds,
      discounts,
      shippingCosts: shippingCosts + shippingExpenses,
      productCosts,
      additionalExpenses,
      grossProfit,
      netProfit,
    },
    expenses: expenses.map((e) => ({
      id: e._id.toString(),
      title: e.title,
      category: e.category,
      amount: e.amount,
      date: e.date.toISOString(),
      notes: e.notes ?? "",
      createdBy: e.createdBy,
    })),
    refunds: refunds.map((r) => ({
      id: r._id.toString(),
      orderNumber: r.orderNumber,
      customerName: r.customerName,
      amount: r.amount,
      reason: r.reason,
      status: r.status,
      refundedAt: r.refundedAt.toISOString(),
      createdBy: r.createdBy,
    })),
  };
}

export async function createAdminExpense(
  input: z.infer<typeof adminExpenseSchema>,
  actorName: string
) {
  await connectToDatabase();
  return ExpenseModel.create({
    title: input.title,
    category: input.category,
    amount: input.amount,
    date: input.date ? new Date(input.date) : new Date(),
    notes: input.notes || "",
    createdBy: actorName,
  });
}

export async function deleteAdminExpense(id: string) {
  await connectToDatabase();
  return ExpenseModel.findByIdAndDelete(id).exec();
}

export async function createAdminRefund(
  input: z.infer<typeof adminRefundSchema>,
  actorName: string
) {
  await connectToDatabase();
  const order = await OrderModel.findOne({
    orderNumber: input.orderNumber,
  }).exec();
  if (!order) {
    throw new Error("ORDER_NOT_FOUND");
  }

  const refund = await RefundModel.create({
    order: order._id,
    orderNumber: order.orderNumber,
    customerName: order.guestInfo.fullName,
    amount: input.amount,
    reason: input.reason,
    status: input.status,
    refundedAt: new Date(),
    createdBy: actorName,
  });

  if (input.status === "processed") {
    order.paymentStatus = "refunded";
    order.history.push({
      status: order.status,
      paymentStatus: "refunded",
      deliveryStatus: order.deliveryStatus,
      note: `Refund processed (${input.amount}): ${input.reason}`,
      updatedBy: actorName,
      updatedAt: new Date(),
    });
    await order.save();
  }

  return refund;
}

export async function getRolePermissionsConfig(): Promise<RolePermissionMatrix> {
  await ensureSeeded();
  await connectToDatabase();
  const settings = await StoreSettingsModel.findOne({ key: "default" }).lean();
  return resolveRolePermissions(settings?.rolePermissions);
}

export async function updateRolePermissionsConfig(
  matrix: Pick<RolePermissionMatrix, "admin" | "staff">
) {
  await connectToDatabase();
  await StoreSettingsModel.updateOne(
    { key: "default" },
    { $set: { rolePermissions: matrix } }
  );
  return resolveRolePermissions(matrix);
}

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: "super_admin" | "admin" | "staff";
  isActive: boolean;
  createdAt: string;
}

export async function listAdminUsers(): Promise<AdminUserRow[]> {
  await ensureSeeded();
  await connectToDatabase();
  const docs = await UserModel.find({
    role: { $in: ["super_admin", "admin", "staff"] },
  })
    .sort({ createdAt: 1 })
    .lean();

  return docs.map((u) => ({
    id: u._id.toString(),
    name: u.name,
    email: u.email,
    role: u.role as "super_admin" | "admin" | "staff",
    isActive: Boolean(u.isActive),
    createdAt: u.createdAt ? new Date(u.createdAt).toISOString() : new Date().toISOString(),
  }));
}

export async function updateAdminUserCredentials(
  userId: string,
  input: { email?: string; password?: string }
): Promise<AdminUserRow | null> {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    return null;
  }
  await connectToDatabase();

  const user = await UserModel.findById(userId).exec();
  if (!user) return null;

  if (input.email !== undefined) {
    const normalizedEmail = input.email.toLowerCase();
    if (normalizedEmail !== user.email) {
      const existing = await UserModel.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id },
      }).lean();
      if (existing) {
        throw new Error("EMAIL_ALREADY_IN_USE");
      }
      user.email = normalizedEmail;
    }
  }

  if (input.password !== undefined) {
    user.passwordHash = hashPassword(input.password);
  }

  await user.save();

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role as "super_admin" | "admin" | "staff",
    isActive: Boolean(user.isActive),
    createdAt: user.createdAt.toISOString(),
  };
}

export interface InventoryVariantRow {
  productId: string;
  productName: { en: string; ar: string };
  variantId: string;
  color: string;
  colorHex: string;
  size: string;
  sku: string;
  availableStock: number;
  soldQuantity: number;
  stockStatus: "in_stock" | "low_stock" | "out_of_stock";
}

export interface StockMovementRow {
  id: string;
  productId: string;
  productName: { en: string; ar: string };
  variantId: string;
  sku: string;
  color: string;
  size: string;
  type: string;
  previousQuantity: number;
  newQuantity: number;
  delta: number;
  reason: string;
  adminUser: string;
  orderNumber: string;
  createdAt: string;
}

export async function getAdminInventory(params?: {
  q?: string;
  status?: string;
}): Promise<{
  items: InventoryVariantRow[];
  movements: StockMovementRow[];
}> {
  await ensureSeeded();
  await connectToDatabase();

  const products = await ProductModel.find({ isArchived: { $ne: true } })
    .sort({ createdAt: -1 })
    .lean();

  const items: InventoryVariantRow[] = [];
  const qLower = params?.q?.trim().toLowerCase() || "";
  const statusFilter = params?.status || "all";

  for (const p of products) {
    if (p.variants && p.variants.length > 0) {
      for (const v of p.variants) {
        const stockStatus: InventoryVariantRow["stockStatus"] =
          v.stockQuantity <= 0
            ? "out_of_stock"
            : v.stockQuantity <= 5
              ? "low_stock"
              : "in_stock";

        if (statusFilter !== "all" && stockStatus !== statusFilter) continue;

        if (
          qLower &&
          !p.name.en.toLowerCase().includes(qLower) &&
          !p.name.ar.toLowerCase().includes(qLower) &&
          !v.sku.toLowerCase().includes(qLower) &&
          !v.color.toLowerCase().includes(qLower) &&
          !v.size.toLowerCase().includes(qLower)
        ) {
          continue;
        }

        items.push({
          productId: p._id.toString(),
          productName: { en: p.name.en, ar: p.name.ar },
          variantId: v.id,
          color: v.color,
          colorHex: v.colorHex || "",
          size: v.size,
          sku: v.sku,
          availableStock: v.stockQuantity,
          soldQuantity: v.soldQuantity ?? 0,
          stockStatus,
        });
      }
    } else {
      const stockStatus: InventoryVariantRow["stockStatus"] =
        p.stockQuantity <= 0
          ? "out_of_stock"
          : p.stockQuantity <= 5
            ? "low_stock"
            : "in_stock";

      if (statusFilter !== "all" && stockStatus !== statusFilter) continue;

      if (
        qLower &&
        !p.name.en.toLowerCase().includes(qLower) &&
        !p.name.ar.toLowerCase().includes(qLower) &&
        !p.sku.toLowerCase().includes(qLower)
      ) {
        continue;
      }

      items.push({
        productId: p._id.toString(),
        productName: { en: p.name.en, ar: p.name.ar },
        variantId: "",
        color: p.colors?.[0]?.name.en || "Default",
        colorHex: p.colors?.[0]?.hex || "",
        size: p.sizes?.join(", ") || "Default",
        sku: p.sku,
        availableStock: p.stockQuantity,
        soldQuantity: 0,
        stockStatus,
      });
    }
  }

  const movementDocs = await StockMovementModel.find()
    .sort({ createdAt: -1 })
    .limit(60)
    .lean();

  const movements: StockMovementRow[] = movementDocs.map((m) => ({
    id: m._id.toString(),
    productId: m.product.toString(),
    productName: m.productName,
    variantId: m.variantId || "",
    sku: m.sku,
    color: m.color,
    size: m.size,
    type: m.type,
    previousQuantity: m.previousQuantity,
    newQuantity: m.newQuantity,
    delta: m.delta,
    reason: m.reason,
    adminUser: m.adminUser || "",
    orderNumber: m.orderNumber || "",
    createdAt: m.createdAt ? new Date(m.createdAt).toISOString() : new Date().toISOString(),
  }));

  return { items, movements };
}

export async function adjustAdminInventory(
  input: {
    productId: string;
    variantId?: string;
    color?: string;
    size?: string;
    mode: "set" | "increase" | "decrease";
    quantity: number;
    reason: string;
  },
  actorName: string
) {
  if (!mongoose.Types.ObjectId.isValid(input.productId)) {
    throw new Error("PRODUCT_NOT_FOUND");
  }
  await connectToDatabase();

  const product = await ProductModel.findById(input.productId).exec();
  if (!product) {
    throw new Error("PRODUCT_NOT_FOUND");
  }

  if (input.variantId && product.variants && product.variants.length > 0) {
    const variant = product.variants.find((v) => v.id === input.variantId);
    if (!variant) {
      throw new Error("VARIANT_NOT_FOUND");
    }

    const previousQuantity = variant.stockQuantity;
    let newQuantity = previousQuantity;
    if (input.mode === "set") newQuantity = input.quantity;
    else if (input.mode === "increase") newQuantity = previousQuantity + input.quantity;
    else if (input.mode === "decrease") newQuantity = previousQuantity - input.quantity;

    if (newQuantity < 0) {
      throw new Error("NEGATIVE_STOCK");
    }

    const delta = newQuantity - previousQuantity;
    variant.stockQuantity = newQuantity;
    product.stockQuantity = product.variants.reduce(
      (sum, v) => sum + v.stockQuantity,
      0
    );
    await product.save();

    await StockMovementModel.create({
      product: product._id,
      productName: product.name,
      variantId: variant.id,
      sku: variant.sku,
      color: variant.color,
      size: variant.size,
      type: "adjustment",
      previousQuantity,
      newQuantity,
      delta,
      reason: input.reason,
      adminUser: actorName,
    });

    return { previousQuantity, newQuantity, delta };
  }

  const previousQuantity = product.stockQuantity;
  let newQuantity = previousQuantity;
  if (input.mode === "set") newQuantity = input.quantity;
  else if (input.mode === "increase") newQuantity = previousQuantity + input.quantity;
  else if (input.mode === "decrease") newQuantity = previousQuantity - input.quantity;

  if (newQuantity < 0) {
    throw new Error("NEGATIVE_STOCK");
  }

  const delta = newQuantity - previousQuantity;
  product.stockQuantity = newQuantity;
  await product.save();

  await StockMovementModel.create({
    product: product._id,
    productName: product.name,
    variantId: "",
    sku: product.sku,
    color: input.color || "Default",
    size: input.size || "Default",
    type: "adjustment",
    previousQuantity,
    newQuantity,
    delta,
    reason: input.reason,
    adminUser: actorName,
  });

  return { previousQuantity, newQuantity, delta };
}
