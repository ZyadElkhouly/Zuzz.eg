"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { CartItem } from "@/lib/types/storefront";

const CART_STORAGE_KEY = "atelier_cart_v1";
const EMPTY_ITEMS: CartItem[] = [];
const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedItems: CartItem[] = EMPTY_ITEMS;

function subscribeCart(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === CART_STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getCartSnapshot(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (raw === cachedRaw) return cachedItems;
    cachedRaw = raw;
    if (!raw) {
      cachedItems = EMPTY_ITEMS;
      return cachedItems;
    }
    const parsed = JSON.parse(raw);
    cachedItems = Array.isArray(parsed) ? parsed : EMPTY_ITEMS;
    return cachedItems;
  } catch {
    return EMPTY_ITEMS;
  }
}

function getServerCartSnapshot(): CartItem[] {
  return EMPTY_ITEMS;
}

function writeCartStorage(next: CartItem[]): void {
  try {
    const raw = JSON.stringify(next);
    cachedRaw = raw;
    cachedItems = next;
    window.localStorage.setItem(CART_STORAGE_KEY, raw);
    listeners.forEach((l) => l());
  } catch {
    // Ignore storage quota errors
  }
}

interface CartContextValue {
  items: CartItem[];
  isDrawerOpen: boolean;
  itemCount: number;
  subtotal: number;
  openDrawer: () => void;
  closeDrawer: () => void;
  setDrawerOpen: (open: boolean) => void;
  addItem: (item: CartItem) => { added: boolean; clamped: boolean };
  updateQuantity: (
    productId: string,
    size: string,
    color: string,
    quantity: number,
    selectedOptions?: CartItem["selectedOptions"]
  ) => void;
  removeItem: (
    productId: string,
    size: string,
    color: string,
    selectedOptions?: CartItem["selectedOptions"]
  ) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function optionsKey(
  opts?: Array<{ groupId: string; choiceId: string }>
): string {
  if (!opts || opts.length === 0) return "";
  return opts
    .map((o) => `${o.groupId}:${o.choiceId}`)
    .sort()
    .join("|");
}

function isSameLine(
  a: Pick<CartItem, "productId" | "variantId" | "size" | "color" | "selectedOptions">,
  b: Pick<CartItem, "productId" | "variantId" | "size" | "color" | "selectedOptions">
): boolean {
  const variantMatches =
    a.variantId && b.variantId ? a.variantId === b.variantId : true;
  return (
    a.productId === b.productId &&
    variantMatches &&
    a.size === b.size &&
    a.color === b.color &&
    optionsKey(a.selectedOptions) === optionsKey(b.selectedOptions)
  );
}

export function CartProvider({ children }: { children: ReactNode }) {
  const items = useSyncExternalStore(
    subscribeCart,
    getCartSnapshot,
    getServerCartSnapshot
  );
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);
  const setDrawerOpen = useCallback((open: boolean) => setIsDrawerOpen(open), []);

  const addItem = useCallback((incoming: CartItem) => {
    const prev = getCartSnapshot();
    const existingIndex = prev.findIndex((item) => isSameLine(item, incoming));

    if (existingIndex === -1) {
      const qty = Math.min(Math.max(1, incoming.quantity), incoming.maxStock);
      if (qty <= 0) return { added: false, clamped: false };
      writeCartStorage([...prev, { ...incoming, quantity: qty }]);
      return { added: true, clamped: qty < incoming.quantity };
    }

    const existing = prev[existingIndex];
    const nextQty = Math.min(
      existing.quantity + incoming.quantity,
      incoming.maxStock
    );
    if (nextQty <= existing.quantity && existing.quantity >= incoming.maxStock) {
      return { added: false, clamped: true };
    }

    const updated = [...prev];
    updated[existingIndex] = {
      ...existing,
      unitPrice: incoming.unitPrice,
      originalPrice: incoming.originalPrice,
      maxStock: incoming.maxStock,
      quantity: nextQty,
    };
    writeCartStorage(updated);
    return {
      added: true,
      clamped: existing.quantity + incoming.quantity > incoming.maxStock,
    };
  }, []);

  const updateQuantity = useCallback(
    (
      productId: string,
      size: string,
      color: string,
      quantity: number,
      selectedOptions?: CartItem["selectedOptions"]
    ) => {
      const prev = getCartSnapshot();
      const next = prev
        .map((item) => {
          if (!isSameLine(item, { productId, size, color, selectedOptions }))
            return item;
          if (quantity <= 0) return null;
          return {
            ...item,
            quantity: Math.min(Math.max(1, quantity), item.maxStock),
          };
        })
        .filter((item): item is CartItem => item !== null);
      writeCartStorage(next);
    },
    []
  );

  const removeItem = useCallback(
    (
      productId: string,
      size: string,
      color: string,
      selectedOptions?: CartItem["selectedOptions"]
    ) => {
      const prev = getCartSnapshot();
      writeCartStorage(
        prev.filter(
          (item) => !isSameLine(item, { productId, size, color, selectedOptions })
        )
      );
    },
    []
  );

  const clearCart = useCallback(() => {
    writeCartStorage(EMPTY_ITEMS);
  }, []);

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [items]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      isDrawerOpen,
      itemCount,
      subtotal,
      openDrawer,
      closeDrawer,
      setDrawerOpen,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [
      items,
      isDrawerOpen,
      itemCount,
      subtotal,
      openDrawer,
      closeDrawer,
      setDrawerOpen,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}
