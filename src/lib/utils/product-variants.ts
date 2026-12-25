import type {
  ProductColorDTO,
  ProductDTO,
  ProductVariantDTO,
} from "@/lib/types/storefront";

export function getAvailableSizes(product: ProductDTO): string[] {
  if (product.sizes && product.sizes.length > 0) return product.sizes;
  if (product.variants && product.variants.length > 0) {
    return Array.from(new Set(product.variants.map((v) => v.size)));
  }
  return ["41", "42", "43", "44", "45"];
}

export function resolveColorImages(
  product: ProductDTO,
  color?: ProductColorDTO
): string[] {
  if (color?.images && color.images.length > 0) {
    return color.images;
  }
  return product.images || [];
}

export function resolveActiveVariant(
  product: ProductDTO,
  size: string,
  color?: ProductColorDTO
): ProductVariantDTO | null {
  if (!product.variants || product.variants.length === 0) return null;
  const colorEn = color?.name.en.toLowerCase() || "";
  const colorAr = color?.name.ar.toLowerCase() || "";
  return (
    product.variants.find(
      (v) =>
        v.size === size &&
        (v.color.toLowerCase() === colorEn ||
          v.color.toLowerCase() === colorAr)
    ) || null
  );
}

export function getSizeStock(
  product: ProductDTO,
  size: string,
  colorIndex: number
): number {
  if (!product.variants || product.variants.length === 0) {
    return product.stockQuantity;
  }
  const colorObj = product.colors[colorIndex];
  const matched = resolveActiveVariant(product, size, colorObj);
  return matched ? matched.stockQuantity : 0;
}
