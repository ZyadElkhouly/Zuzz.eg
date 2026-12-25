import "server-only";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import {
  CategoryModel,
  CustomerModel,
  InvoiceModel,
  OrderModel,
  ProductModel,
  StockMovementModel,
  StoreSettingsModel,
  UserModel,
  getNextSequence,
  type ICategory,
  type IProduct,
} from "@/models";
import {
  buildWhatsAppClickToChatUrl,
  formatDateInTimezone,
} from "@/lib/utils/whatsapp";
import { hashPassword } from "@/lib/auth/session";
import type {
  CategoryDTO,
  OrderDTO,
  ProductDTO,
  StoreSettingsDTO,
} from "@/lib/types/storefront";
import type { ProductFilterInput } from "@/lib/validators/product";
import type { CreateOrderInput } from "@/lib/validators/order";
import { getEffectivePrice } from "@/lib/utils/format";

const DEFAULT_SETTINGS = {
  key: "default",
  storeName: { en: "ATELIER", ar: "أتيليه" },
  tagline: {
    en: "Contemporary Tailoring & Everyday Essentials",
    ar: "تصاميم عصرية وأساسيات أنيقة لكل يوم",
  },
  logoUrl: "",
  currency: "SAR",
  currencySymbol: { en: "SAR", ar: "ر.س" },
  timezone: "Asia/Riyadh",
  invoicePrefix: "INV",
  customerCodePrefix: "CUST",
  defaultShippingFee: 25,
  freeShippingThreshold: 350,
  defaultInvoiceLanguage: "en" as const,
  taxEnabled: false,
  taxRate: 15,
  taxLabel: { en: "VAT", ar: "ضريبة القيمة المضافة" },
  whatsappNumber: "+966500000000",
  supportEmail: "care@atelier-store.com",
  supportPhone: "+966 50 000 0000",
  address: {
    en: "Olaya District, Riyadh, Saudi Arabia",
    ar: "حي العليا، الرياض، المملكة العربية السعودية",
  },
  instagramUrl: "https://instagram.com",
  isMaintenanceMode: false,
};

let seedPromise: Promise<void> | null = null;

function mapCategory(cat: ICategory): CategoryDTO {
  return {
    id: cat._id.toString(),
    name: { en: cat.name.en, ar: cat.name.ar },
    slug: cat.slug,
    description: {
      en: cat.description?.en || "",
      ar: cat.description?.ar || "",
    },
    image: cat.image,
    sortOrder: cat.sortOrder,
  };
}

function mapProduct(
  prod: IProduct & { category?: ICategory | mongoose.Types.ObjectId | null }
): ProductDTO {
  const cat =
    prod.category &&
    typeof prod.category === "object" &&
    "slug" in prod.category
      ? mapCategory(prod.category as ICategory)
      : null;

  return {
    id: prod._id.toString(),
    name: { en: prod.name.en, ar: prod.name.ar },
    slug: prod.slug,
    description: { en: prod.description.en, ar: prod.description.ar },
    sku: prod.sku,
    price: prod.price,
    discountPrice: prod.discountPrice ?? null,
    shippingPrice: prod.shippingPrice ?? null,
    images: prod.images,
    category: cat,
    sizes: prod.sizes,
    colors: prod.colors.map((c) => ({
      name: { en: c.name.en, ar: c.name.ar },
      hex: c.hex,
      images: c.images || [],
    })),
    variants: (prod.variants || []).map((v) => ({
      id: v.id,
      sku: v.sku,
      color: v.color,
      colorHex: v.colorHex || "",
      size: v.size,
      stockQuantity: v.stockQuantity ?? 0,
      soldQuantity: v.soldQuantity ?? 0,
    })),
    customOptions: (prod.customOptions || []).map((g) => ({
      id: g.id,
      name: { en: g.name.en, ar: g.name.ar },
      required: Boolean(g.required),
      choices: (g.choices || []).map((ch) => ({
        id: ch.id,
        label: { en: ch.label.en, ar: ch.label.ar },
        extraPrice: ch.extraPrice ?? 0,
      })),
    })),
    stockQuantity: prod.stockQuantity,
    isActive: prod.isActive,
    isFeatured: prod.isFeatured,
    createdAt: prod.createdAt.toISOString(),
  };
}

export async function ensureSeeded(): Promise<void> {
  if (seedPromise) {
    return seedPromise;
  }

  seedPromise = (async () => {
    await connectToDatabase();

    const settingsCount = await StoreSettingsModel.countDocuments({
      key: "default",
    });
    if (settingsCount === 0) {
      await StoreSettingsModel.create(DEFAULT_SETTINGS);
    }

    const adminCount = await UserModel.countDocuments({
      role: { $in: ["super_admin", "admin", "staff"] },
    });
    if (adminCount === 0) {
      await UserModel.insertMany([
        {
          name: "Super Admin",
          email: "superadmin@atelier.com",
          passwordHash: hashPassword("SuperAdmin@2026"),
          role: "super_admin",
          isActive: true,
        },
        {
          name: "Store Admin",
          email: "admin@atelier.com",
          passwordHash: hashPassword("Admin@2026"),
          role: "admin",
          isActive: true,
        },
        {
          name: "Order Staff",
          email: "staff@atelier.com",
          passwordHash: hashPassword("Staff@2026"),
          role: "staff",
          isActive: true,
        },
      ]);
    }

    const categoryCount = await CategoryModel.countDocuments();
    if (categoryCount > 0) {
      return;
    }

    const categories = await CategoryModel.insertMany([
      {
        name: { en: "Outerwear", ar: "المعاطف والجاكيتات" },
        slug: "outerwear",
        description: {
          en: "Structured coats, tailored blazers, and transitional layers.",
          ar: "معاطف مهيكلة وبليزرات مفصلة وطبقات انتقالية أنيقة.",
        },
        image:
          "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=80",
        isActive: true,
        sortOrder: 1,
      },
      {
        name: { en: "Shirts & Blouses", ar: "القمصان والبلوزات" },
        slug: "shirts-blouses",
        description: {
          en: "Crisp organic poplin and breathable linen shirting.",
          ar: "قمصان من القطن العضوي والكتان الطبيعي عالي التهوية.",
        },
        image:
          "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=900&q=80",
        isActive: true,
        sortOrder: 2,
      },
      {
        name: { en: "Trousers & Tailoring", ar: "البناطيل والتفصيل" },
        slug: "trousers-tailoring",
        description: {
          en: "Wide-leg wool trousers and relaxed everyday silhouettes.",
          ar: "بناطيل صوفية بقصات واسعة وتصاميم مريحة لكل يوم.",
        },
        image:
          "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=900&q=80",
        isActive: true,
        sortOrder: 3,
      },
      {
        name: { en: "Knitwear & Essentials", ar: "التريكو والأساسيات" },
        slug: "knitwear-essentials",
        description: {
          en: "Fine merino knits and heavyweight combed cotton tees.",
          ar: "قطع تريكو من صوف الميرينو وتيشيرتات قطنية فاخرة.",
        },
        image:
          "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=80",
        isActive: true,
        sortOrder: 4,
      },
    ]);

    const catBySlug = new Map(categories.map((c) => [c.slug, c._id]));

    await ProductModel.insertMany([
      {
        name: {
          en: "Double-Breasted Wool Trench",
          ar: "معطف ترنش صوفي مزدوج الصدر",
        },
        slug: "double-breasted-wool-trench",
        description: {
          en: "Tailored from brushed Italian wool blend with horn buttons, storm welt pockets, and a clean relaxed drape.",
          ar: "مصنوع من مزيج الصوف الإيطالي الفاخر مع أزرار طبيعية وجيوب جانبية وقصّة انسيابية مريحة.",
        },
        sku: "ATL-OUT-001",
        price: 780,
        discountPrice: 640,
        costPrice: 310,
        images: [
          "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=1000&q=80",
          "https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=1000&q=80",
        ],
        category: catBySlug.get("outerwear"),
        sizes: ["S", "M", "L", "XL"],
        colors: [
          { name: { en: "Camel", ar: "جملي" }, hex: "#B58D63" },
          { name: { en: "Charcoal", ar: "فحمي" }, hex: "#2F3136" },
        ],
        stockQuantity: 14,
        isActive: true,
        isFeatured: true,
      },
      {
        name: {
          en: "Structured Linen Blazer",
          ar: "بليزر كتان مهيكل",
        },
        slug: "structured-linen-blazer",
        description: {
          en: "Unlined breathable European linen blazer with notched lapels and subtle shoulder structure.",
          ar: "بليزر خفيف من الكتان الأوروبي الطبيعي بياقة كلاسيكية وتفصيل كتف متوازن.",
        },
        sku: "ATL-OUT-002",
        price: 540,
        discountPrice: null,
        costPrice: 220,
        images: [
          "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1000&q=80",
          "https://images.unsplash.com/photo-1593030761757-71fae45fa0e7?auto=format&fit=crop&w=1000&q=80",
        ],
        category: catBySlug.get("outerwear"),
        sizes: ["S", "M", "L"],
        colors: [
          { name: { en: "Sand", ar: "رملي" }, hex: "#D6C6B2" },
          { name: { en: "Midnight", ar: "كحلي داكن" }, hex: "#1B2432" },
        ],
        stockQuantity: 9,
        isActive: true,
        isFeatured: true,
      },
      {
        name: {
          en: "Relaxed Poplin Atelier Shirt",
          ar: "قميص بوبلين بقصّة مريحة",
        },
        slug: "relaxed-poplin-atelier-shirt",
        description: {
          en: "Crisp 100% organic cotton poplin with mother-of-pearl buttons and a curved hem.",
          ar: "قطن عضوي 100% بنسيج بوبلين ناعم مع أزرار صدفية وحافة سفلية منحنية.",
        },
        sku: "ATL-SH-003",
        price: 260,
        discountPrice: 210,
        costPrice: 95,
        images: [
          "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=1000&q=80",
          "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=1000&q=80",
        ],
        category: catBySlug.get("shirts-blouses"),
        sizes: ["XS", "S", "M", "L", "XL"],
        colors: [
          { name: { en: "Optic White", ar: "أبيض نقي" }, hex: "#F7F7F5" },
          { name: { en: "Sky Mist", ar: "أزرق سماوي" }, hex: "#A8C0D6" },
        ],
        stockQuantity: 28,
        isActive: true,
        isFeatured: true,
      },
      {
        name: {
          en: "Mandarin Collar Linen Shirt",
          ar: "قميص كتان بياقة صينية",
        },
        slug: "mandarin-collar-linen-shirt",
        description: {
          en: "Garment-washed pure linen shirt offering effortless breathability for warm days.",
          ar: "قميص من الكتان الخالص المغسول بعناية لتهوية مثالية وملمس ناعم.",
        },
        sku: "ATL-SH-004",
        price: 245,
        discountPrice: null,
        costPrice: 90,
        images: [
          "https://images.unsplash.com/photo-1603252109303-2751441dd157?auto=format&fit=crop&w=1000&q=80",
        ],
        category: catBySlug.get("shirts-blouses"),
        sizes: ["S", "M", "L", "XL"],
        colors: [
          { name: { en: "Ivory", ar: "عاجي" }, hex: "#EDE6D6" },
          { name: { en: "Olive", ar: "زيتوني" }, hex: "#5A6349" },
        ],
        stockQuantity: 19,
        isActive: true,
        isFeatured: false,
      },
      {
        name: {
          en: "Pleated Wide-Leg Trousers",
          ar: "بنطال واسع بكسرات أمامية",
        },
        slug: "pleated-wide-leg-trousers",
        description: {
          en: "High-waisted double-pleated trousers in fluid viscose-wool suiting with side adjusters.",
          ar: "بنطال بخصر مرتفع وكسرات مزدوجة من نسيج الصوف والفيسكوز الانسيابي.",
        },
        sku: "ATL-TR-005",
        price: 390,
        discountPrice: 320,
        costPrice: 150,
        images: [
          "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=1000&q=80",
        ],
        category: catBySlug.get("trousers-tailoring"),
        sizes: ["S", "M", "L", "XL"],
        colors: [
          { name: { en: "Espresso", ar: "إسبريسو" }, hex: "#3D2E28" },
          { name: { en: "Black", ar: "أسود" }, hex: "#141414" },
        ],
        stockQuantity: 16,
        isActive: true,
        isFeatured: true,
      },
      {
        name: {
          en: "Tailored Drawstring Chino",
          ar: "بنطال تشينو مفصل برباط خصر",
        },
        slug: "tailored-drawstring-chino",
        description: {
          en: "Tapered stretch-cotton twill trousers combining tailored structure with concealed drawstring comfort.",
          ar: "بنطال بقصّة متدرجة من قطن التويل المرن يجمع بين الأناقة والراحة.",
        },
        sku: "ATL-TR-006",
        price: 310,
        discountPrice: null,
        costPrice: 120,
        images: [
          "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=1000&q=80",
        ],
        category: catBySlug.get("trousers-tailoring"),
        sizes: ["S", "M", "L", "XL"],
        colors: [
          { name: { en: "Stone", ar: "حجري" }, hex: "#C2B9AD" },
          { name: { en: "Navy", ar: "كحلي" }, hex: "#1E2A3A" },
        ],
        stockQuantity: 22,
        isActive: true,
        isFeatured: false,
      },
      {
        name: {
          en: "Fine Merino Crewneck Sweater",
          ar: "كنزة صوف ميرينو ناعمة",
        },
        slug: "fine-merino-crewneck-sweater",
        description: {
          en: "Lightweight 12-gauge Australian merino wool knit with ribbed cuffs and seamless collar.",
          ar: "كنزة خفيفة من صوف الميرينو الأسترالي الفاخر بأطراف مضلعة وحياكة متقنة.",
        },
        sku: "ATL-KN-007",
        price: 340,
        discountPrice: 285,
        costPrice: 135,
        images: [
          "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=1000&q=80",
        ],
        category: catBySlug.get("knitwear-essentials"),
        sizes: ["XS", "S", "M", "L"],
        colors: [
          { name: { en: "Oatmeal", ar: "شوفاني" }, hex: "#DDD5C7" },
          { name: { en: "Obsidian", ar: "أسود داكن" }, hex: "#1B1B1D" },
        ],
        stockQuantity: 11,
        isActive: true,
        isFeatured: false,
      },
      {
        name: {
          en: "Heavyweight Combed Cotton Tee",
          ar: "تيشيرت قطن ممشط ثقيل",
        },
        slug: "heavyweight-combed-cotton-tee",
        description: {
          en: "280gsm organic jersey t-shirt with a structured boxy drape and reinforced neckline.",
          ar: "تيشيرت من القطن العضوي الثقيل بوزن ٢٨٠ جم وقصّة عصرية متماسكة.",
        },
        sku: "ATL-KN-008",
        price: 145,
        discountPrice: null,
        costPrice: 55,
        images: [
          "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=1000&q=80",
        ],
        category: catBySlug.get("knitwear-essentials"),
        sizes: ["XS", "S", "M", "L", "XL"],
        colors: [
          { name: { en: "Chalk", ar: "طباشيري" }, hex: "#F3F2EE" },
          { name: { en: "Slate", ar: "رمادي أردوازي" }, hex: "#4D555E" },
        ],
        stockQuantity: 42,
        isActive: true,
        isFeatured: false,
      },
    ]);
  })();

  try {
    await seedPromise;
  } catch (error) {
    seedPromise = null;
    throw error;
  }
}

export async function getStoreSettings(): Promise<StoreSettingsDTO> {
  await ensureSeeded();
  const doc = await StoreSettingsModel.findOne({ key: "default" }).lean();
  const s = doc ?? DEFAULT_SETTINGS;
  return {
    storeName: s.storeName,
    tagline: s.tagline,
    logoUrl: s.logoUrl || "",
    currency: s.currency,
    currencySymbol: s.currencySymbol,
    timezone: s.timezone || "Asia/Riyadh",
    invoicePrefix: s.invoicePrefix || "INV",
    customerCodePrefix: s.customerCodePrefix || "CUST",
    defaultShippingFee: s.defaultShippingFee,
    freeShippingThreshold: s.freeShippingThreshold,
    defaultInvoiceLanguage: s.defaultInvoiceLanguage || "en",
    taxEnabled: Boolean(s.taxEnabled),
    taxRate: s.taxRate ?? 15,
    taxLabel: s.taxLabel || { en: "VAT", ar: "ضريبة القيمة المضافة" },
    whatsappNumber: s.whatsappNumber,
    supportEmail: s.supportEmail,
    supportPhone: s.supportPhone,
    address: s.address,
    instagramUrl: s.instagramUrl || "",
    facebookUrl: ("facebookUrl" in s ? s.facebookUrl : "") || "",
    tiktokUrl: ("tiktokUrl" in s ? s.tiktokUrl : "") || "",
    whatsappUrl: ("whatsappUrl" in s ? s.whatsappUrl : "") || "",
    youtubeUrl: ("youtubeUrl" in s ? s.youtubeUrl : "") || "",
  };
}

export async function getActiveCategories(): Promise<CategoryDTO[]> {
  await ensureSeeded();
  const cats = await CategoryModel.find({ isActive: true })
    .sort({ sortOrder: 1, createdAt: 1 })
    .lean();
  return cats.map((c) => ({
    id: c._id.toString(),
    name: c.name,
    slug: c.slug,
    description: c.description || { en: "", ar: "" },
    image: c.image,
    sortOrder: c.sortOrder,
  }));
}

export async function getProducts(filters: ProductFilterInput): Promise<{
  items: ProductDTO[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}> {
  await ensureSeeded();

  const query: Record<string, unknown> = {
    isActive: true,
    isArchived: { $ne: true },
  };

  if (filters.q) {
    const escaped = filters.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    query.$or = [
      { "name.en": regex },
      { "name.ar": regex },
      { "description.en": regex },
      { "description.ar": regex },
      { sku: regex },
    ];
  }

  if (filters.category && filters.category !== "all") {
    const cat = await CategoryModel.findOne({
      slug: filters.category,
      isActive: true,
    }).lean();
    if (cat) {
      query.category = cat._id;
    } else {
      return {
        items: [],
        total: 0,
        page: filters.page,
        limit: filters.limit,
        totalPages: 1,
      };
    }
  }

  if (
    typeof filters.minPrice === "number" ||
    typeof filters.maxPrice === "number"
  ) {
    const priceCond: Record<string, number> = {};
    if (typeof filters.minPrice === "number") priceCond.$gte = filters.minPrice;
    if (typeof filters.maxPrice === "number") priceCond.$lte = filters.maxPrice;
    query.price = priceCond;
  }

  if (filters.inStock) {
    query.stockQuantity = { $gt: 0 };
  }

  if (filters.size && filters.size !== "all") {
    query.sizes = filters.size;
  }

  if (filters.color && filters.color !== "all") {
    const escapedColor = filters.color.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const colorRegex = new RegExp(`^${escapedColor}$`, "i");
    query.$and = [
      ...(Array.isArray(query.$and) ? (query.$and as Record<string, unknown>[]) : []),
      {
        $or: [
          { "colors.name.en": colorRegex },
          { "colors.name.ar": colorRegex },
          { "colors.hex": colorRegex },
        ],
      },
    ];
  }

  let sortObj: Record<string, 1 | -1> = { createdAt: -1 };
  if (filters.sort === "price-asc") sortObj = { price: 1 };
  else if (filters.sort === "price-desc") sortObj = { price: -1 };
  else if (filters.sort === "featured")
    sortObj = { isFeatured: -1, createdAt: -1 };

  const skip = (filters.page - 1) * filters.limit;

  const [docs, total] = await Promise.all([
    ProductModel.find(query)
      .populate("category")
      .sort(sortObj)
      .skip(skip)
      .limit(filters.limit)
      .exec(),
    ProductModel.countDocuments(query),
  ]);

  return {
    items: docs.map((d) => mapProduct(d)),
    total,
    page: filters.page,
    limit: filters.limit,
    totalPages: Math.max(1, Math.ceil(total / filters.limit)),
  };
}

export async function getFeaturedProducts(limit = 4): Promise<ProductDTO[]> {
  await ensureSeeded();
  const docs = await ProductModel.find({
    isActive: true,
    isArchived: { $ne: true },
    isFeatured: true,
  })
    .populate("category")
    .sort({ createdAt: -1 })
    .limit(limit)
    .exec();
  return docs.map((d) => mapProduct(d));
}

export async function getProductBySlug(
  slug: string
): Promise<ProductDTO | null> {
  await ensureSeeded();
  const doc = await ProductModel.findOne({
    slug,
    isActive: true,
    isArchived: { $ne: true },
  })
    .populate("category")
    .exec();
  return doc ? mapProduct(doc) : null;
}

export async function getRelatedProducts(
  categoryId: string,
  excludeProductId: string,
  limit = 4
): Promise<ProductDTO[]> {
  await ensureSeeded();
  const docs = await ProductModel.find({
    isActive: true,
    isArchived: { $ne: true },
    category: categoryId,
    _id: { $ne: excludeProductId },
  })
    .populate("category")
    .limit(limit)
    .exec();
  return docs.map((d) => mapProduct(d));
}

export async function createGuestOrder(
  input: CreateOrderInput
): Promise<OrderDTO> {
  await ensureSeeded();
  const settings = await getStoreSettings();

  if (input.idempotencyKey) {
    const existing = await OrderModel.findOne({
      idempotencyKey: input.idempotencyKey,
    }).lean();
    if (existing) {
      const existingDto = await getOrderByNumber(existing.orderNumber);
      if (existingDto) return existingDto;
    }
  }

  const decremented: Array<{
    productId: string;
    variantId?: string;
    quantity: number;
    sku: string;
    color: string;
    size: string;
    previousQuantity: number;
    newQuantity: number;
    productName: { en: string; ar: string };
  }> = [];

  try {
    const orderItems = [];
    let subtotal = 0;
    const customShippingPrices: number[] = [];

    for (const item of input.items) {
      if (!mongoose.Types.ObjectId.isValid(item.productId)) {
        throw new Error(`INVALID_PRODUCT:${item.productId}`);
      }

      const existingProd = await ProductModel.findOne({
        _id: item.productId,
        isActive: true,
        isArchived: { $ne: true },
      }).lean();

      if (!existingProd) {
        throw new Error(`OUT_OF_STOCK:${item.productId}`);
      }

      let product;
      let resolvedSku = existingProd.sku;
      let resolvedVariantId = "";
      let resolvedImage = existingProd.images[0] || "";
      let prevQty = existingProd.stockQuantity;
      let nextQty = existingProd.stockQuantity - item.quantity;

      if (existingProd.variants && existingProd.variants.length > 0) {
        const matchedColorObj = existingProd.colors.find(
          (c) =>
            c.name.en.toLowerCase() === item.color.toLowerCase() ||
            c.name.ar.toLowerCase() === item.color.toLowerCase()
        );
        const canonicalColor = matchedColorObj
          ? matchedColorObj.name.en
          : item.color;

        const targetVariant = existingProd.variants.find((v) => {
          if (item.variantId && v.id === item.variantId) return true;
          return (
            v.size === item.size &&
            (v.color.toLowerCase() === canonicalColor.toLowerCase() ||
              v.color.toLowerCase() === item.color.toLowerCase())
          );
        });

        if (!targetVariant || targetVariant.stockQuantity < item.quantity) {
          throw new Error(`OUT_OF_STOCK:${item.productId}`);
        }

        product = await ProductModel.findOneAndUpdate(
          {
            _id: item.productId,
            isActive: true,
            variants: {
              $elemMatch: {
                id: targetVariant.id,
                stockQuantity: { $gte: item.quantity },
              },
            },
          },
          {
            $inc: {
              "variants.$.stockQuantity": -item.quantity,
              "variants.$.soldQuantity": item.quantity,
              stockQuantity: -item.quantity,
            },
          },
          { returnDocument: "after" }
        ).exec();

        if (!product) {
          throw new Error(`OUT_OF_STOCK:${item.productId}`);
        }

        resolvedSku = targetVariant.sku;
        resolvedVariantId = targetVariant.id;
        prevQty = targetVariant.stockQuantity;
        nextQty = targetVariant.stockQuantity - item.quantity;
        if (matchedColorObj?.images && matchedColorObj.images[0]) {
          resolvedImage = matchedColorObj.images[0];
        }
      } else {
        product = await ProductModel.findOneAndUpdate(
          {
            _id: item.productId,
            isActive: true,
            stockQuantity: { $gte: item.quantity },
          },
          { $inc: { stockQuantity: -item.quantity } },
          { returnDocument: "after" }
        ).exec();

        if (!product) {
          throw new Error(`OUT_OF_STOCK:${item.productId}`);
        }
      }

      decremented.push({
        productId: item.productId,
        variantId: resolvedVariantId || undefined,
        quantity: item.quantity,
        sku: resolvedSku,
        color: item.color,
        size: item.size,
        previousQuantity: prevQty,
        newQuantity: nextQty,
        productName: { en: product.name.en, ar: product.name.ar },
      });

      if (typeof product.shippingPrice === "number" && product.shippingPrice >= 0) {
        customShippingPrices.push(product.shippingPrice);
      }

      // Server-side verification of custom options & extra prices
      const verifiedOptions: Array<{
        groupId: string;
        groupName: string;
        choiceId: string;
        choiceLabel: string;
        extraPrice: number;
      }> = [];
      let optionsExtraTotal = 0;

      for (const sel of item.selectedOptions || []) {
        const group = (product.customOptions || []).find(
          (g) => g.id === sel.groupId
        );
        if (!group) continue;
        const choice = (group.choices || []).find((c) => c.id === sel.choiceId);
        if (!choice) continue;

        const extra = Number(choice.extraPrice || 0);
        optionsExtraTotal += extra;
        verifiedOptions.push({
          groupId: group.id,
          groupName: input.locale === "ar" ? group.name.ar : group.name.en,
          choiceId: choice.id,
          choiceLabel: input.locale === "ar" ? choice.label.ar : choice.label.en,
          extraPrice: extra,
        });
      }

      const basePrice = getEffectivePrice(
        product.price,
        product.discountPrice
      );
      const unitPrice = basePrice + optionsExtraTotal;
      const lineTotal = unitPrice * item.quantity;
      subtotal += lineTotal;

      orderItems.push({
        product: product._id,
        variantId: resolvedVariantId,
        sku: resolvedSku,
        slug: product.slug,
        name: { en: product.name.en, ar: product.name.ar },
        image: resolvedImage,
        size: item.size,
        color: item.color,
        selectedOptions: verifiedOptions,
        unitPrice,
        unitCost: product.costPrice ?? 0,
        quantity: item.quantity,
        lineTotal,
      });
    }

    const effectiveShipping =
      customShippingPrices.length > 0
        ? Math.max(...customShippingPrices)
        : settings.defaultShippingFee;
    const shippingFee =
      subtotal >= settings.freeShippingThreshold ? 0 : effectiveShipping;
    const discount = 0;
    const total = Math.max(0, subtotal - discount + shippingFee);

    const normalizedPhone = input.phone.replace(/\s+/g, "");
    let customer = await CustomerModel.findOne({ phone: normalizedPhone }).exec();
    if (!customer) {
      const custSeq = await getNextSequence("customer");
      const custPrefix = settings.customerCodePrefix || "CUST";
      const customerCode = `${custPrefix}-${String(custSeq).padStart(6, "0")}`;
      customer = await CustomerModel.create({
        customerCode,
        fullName: input.fullName,
        phone: normalizedPhone,
        whatsapp: input.whatsapp || normalizedPhone,
        city: input.city,
        address: input.address,
        totalOrders: 1,
        totalSpent: 0,
        lastOrderAt: new Date(),
      });
    } else {
      customer.fullName = input.fullName;
      customer.city = input.city;
      customer.address = input.address;
      if (input.whatsapp) customer.whatsapp = input.whatsapp;
      customer.totalOrders += 1;
      customer.lastOrderAt = new Date();
      await customer.save();
    }

    const orderSeq = await getNextSequence("order");
    const year = new Date().getFullYear();
    const orderNumber = `ORD-${year}-${String(orderSeq).padStart(5, "0")}`;

    const invSeq = await getNextSequence("invoice");
    const invPrefix = settings.invoicePrefix || "INV";
    const invoiceNumber = `${invPrefix}-${year}-${String(invSeq).padStart(5, "0")}`;
    const invoiceSlug = `${invPrefix.toLowerCase()}-${year}-${String(invSeq).padStart(5, "0")}`;

    const storeDisplayName =
      input.locale === "ar" ? settings.storeName.ar : settings.storeName.en;
    const createdAtNow = new Date();
    const formattedDateTime = formatDateInTimezone(
      createdAtNow,
      settings.timezone,
      input.locale
    );

    const lines = orderItems.map((i) => {
      const opts =
        i.selectedOptions && i.selectedOptions.length > 0
          ? ` [${i.selectedOptions.map((o) => `${o.groupName}: ${o.choiceLabel}`).join(", ")}]`
          : "";
      return `• ${input.locale === "ar" ? i.name.ar : i.name.en} (${i.size} / ${i.color})${opts} × ${i.quantity} @ ${i.unitPrice} ${settings.currency} = ${i.lineTotal} ${settings.currency}`;
    });

    const whatsappMessagePreview =
      input.locale === "ar"
        ? [
            `*${storeDisplayName}*`,
            `طلب رقم: #${orderNumber}`,
            `رمز العميل: ${customer.customerCode}`,
            `التاريخ: ${formattedDateTime}`,
            ``,
            `العميل: ${input.fullName}`,
            `الجوال: ${input.phone}`,
            `العنوان: ${input.city} - ${input.address}`,
            ``,
            `*المنتجات:*`,
            ...lines,
            ``,
            `المجموع الفرعي: ${subtotal} ${settings.currency}`,
            `الخصم: ${discount} ${settings.currency}`,
            `الشحن: ${shippingFee} ${settings.currency}`,
            `*الإجمالي النهائي: ${total} ${settings.currency}*`,
            input.notes ? `ملاحظات: ${input.notes}` : "",
          ]
            .filter(Boolean)
            .join("\n")
        : [
            `*${storeDisplayName}*`,
            `Order #: ${orderNumber}`,
            `Customer Code: ${customer.customerCode}`,
            `Date: ${formattedDateTime}`,
            ``,
            `Customer: ${input.fullName}`,
            `Phone: ${input.phone}`,
            `Address: ${input.city} - ${input.address}`,
            ``,
            `*Items:*`,
            ...lines,
            ``,
            `Subtotal: ${subtotal} ${settings.currency}`,
            `Discount: ${discount} ${settings.currency}`,
            `Shipping: ${shippingFee} ${settings.currency}`,
            `*Final Total: ${total} ${settings.currency}*`,
            input.notes ? `Notes: ${input.notes}` : "",
          ]
            .filter(Boolean)
            .join("\n");

    const order = await OrderModel.create({
      orderNumber,
      customer: customer._id,
      customerCode: customer.customerCode,
      guestInfo: {
        fullName: input.fullName,
        phone: input.phone,
        whatsapp: input.whatsapp || input.phone,
        city: input.city,
        address: input.address,
        notes: input.notes || "",
      },
      items: orderItems,
      subtotal,
      discount,
      shippingFee,
      shippingCost: 0,
      total,
      status: "pending",
      paymentStatus: "unpaid",
      deliveryStatus: "not_shipped",
      paymentMethod: "whatsapp",
      idempotencyKey: input.idempotencyKey || undefined,
      history: [
        {
          status: "pending",
          paymentStatus: "unpaid",
          deliveryStatus: "not_shipped",
          note: "Order placed via storefront",
          updatedBy: "storefront",
          updatedAt: createdAtNow,
        },
      ],
      whatsappPrepared: true,
      whatsappMessagePreview,
      locale: input.locale,
    });

    if (decremented.length > 0) {
      await StockMovementModel.insertMany(
        decremented.map((d) => ({
          product: d.productId,
          productName: d.productName,
          variantId: d.variantId || "",
          sku: d.sku,
          color: d.color,
          size: d.size,
          type: "order_deduction",
          previousQuantity: d.previousQuantity,
          newQuantity: d.newQuantity,
          delta: -d.quantity,
          reason: `Order ${orderNumber} placed`,
          orderNumber,
        }))
      );
    }

    await InvoiceModel.create({
      invoiceNumber,
      slug: invoiceSlug,
      order: order._id,
      customer: customer._id,
      customerCode: customer.customerCode,
      customerName: input.fullName,
      customerPhone: input.phone,
      customerAddress: input.address,
      city: input.city,
      items: orderItems.map((i) => ({
        productId: i.product.toString(),
        sku: i.sku,
        description: `${i.name.en} (${i.size}, ${i.color})`,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        lineTotal: i.lineTotal,
      })),
      subtotal,
      discount,
      shippingFee,
      taxRate: 0,
      taxAmount: 0,
      total,
      currency: settings.currency,
      status: "unpaid",
      publicationStatus: "draft",
      design: {
        logoUrl: settings.logoUrl || "",
        storeName: storeDisplayName,
        storeContact: `${settings.supportPhone} · ${settings.supportEmail}`,
        invoiceTitle: input.locale === "ar" ? "فاتورة" : "INVOICE",
        accentColor: "#141413",
        layout: "modern",
        footerText:
          input.locale === "ar"
            ? "شكراً لتعاملكم معنا"
            : "Thank you for your business.",
        paymentInstructions: "",
        language: input.locale,
      },
      history: [
        {
          action: "created",
          summary: `Draft invoice created from order ${orderNumber}`,
          updatedBy: "storefront",
          updatedAt: createdAtNow,
        },
      ],
    });

    const whatsappUrl = buildWhatsAppClickToChatUrl(
      settings.whatsappNumber,
      whatsappMessagePreview
    );

    return {
      orderNumber: order.orderNumber,
      customerCode: order.customerCode,
      invoiceNumber,
      guestInfo: {
        fullName: order.guestInfo.fullName,
        phone: order.guestInfo.phone,
        whatsapp: order.guestInfo.whatsapp,
        city: order.guestInfo.city,
        address: order.guestInfo.address,
        notes: order.guestInfo.notes,
      },
      items: order.items.map((i) => ({
        productId: i.product.toString(),
        sku: i.sku,
        slug: i.slug,
        name: i.name,
        image: i.image,
        size: i.size,
        color: i.color,
        unitPrice: i.unitPrice,
        quantity: i.quantity,
        lineTotal: i.lineTotal,
      })),
      subtotal: order.subtotal,
      discount: order.discount ?? 0,
      shippingFee: order.shippingFee,
      total: order.total,
      status: order.status,
      paymentMethod: order.paymentMethod,
      whatsappPrepared: order.whatsappPrepared,
      whatsappMessagePreview: order.whatsappMessagePreview,
      whatsappUrl,
      locale: order.locale,
      createdAt: order.createdAt.toISOString(),
    };
  } catch (error) {
    // Compensating rollback if stock was decremented before a failure
    await Promise.all(
      decremented.map((d) =>
        d.variantId
          ? ProductModel.updateOne(
              { _id: d.productId, "variants.id": d.variantId },
              {
                $inc: {
                  "variants.$.stockQuantity": d.quantity,
                  "variants.$.soldQuantity": -d.quantity,
                  stockQuantity: d.quantity,
                },
              }
            )
          : ProductModel.updateOne(
              { _id: d.productId },
              { $inc: { stockQuantity: d.quantity } }
            )
      )
    );
    throw error;
  }
}

export async function getOrderByNumber(
  orderNumber: string
): Promise<OrderDTO | null> {
  await ensureSeeded();
  const [order, settings] = await Promise.all([
    OrderModel.findOne({ orderNumber }).lean(),
    getStoreSettings(),
  ]);
  if (!order) return null;
  const invoice = await InvoiceModel.findOne({ order: order._id }).lean();

  const whatsappUrl = buildWhatsAppClickToChatUrl(
    settings.whatsappNumber,
    order.whatsappMessagePreview || ""
  );

  return {
    orderNumber: order.orderNumber,
    customerCode: order.customerCode || "CUST-GUEST",
    invoiceNumber: invoice?.invoiceNumber,
    guestInfo: order.guestInfo,
    items: order.items.map((i) => ({
      productId: i.product.toString(),
      sku: i.sku,
      slug: i.slug,
      name: i.name,
      image: i.image,
      size: i.size,
      color: i.color,
      unitPrice: i.unitPrice,
      quantity: i.quantity,
      lineTotal: i.lineTotal,
    })),
    subtotal: order.subtotal,
    discount: order.discount ?? 0,
    shippingFee: order.shippingFee,
    total: order.total,
    status: order.status,
    paymentMethod: order.paymentMethod,
    whatsappPrepared: order.whatsappPrepared,
    whatsappMessagePreview: order.whatsappMessagePreview,
    whatsappUrl,
    locale: order.locale,
    createdAt: order.createdAt.toISOString(),
  };
}
