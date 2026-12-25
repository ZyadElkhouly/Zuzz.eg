"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { MessageCircle, ShoppingBag } from "lucide-react";
import {
  Alert,
  Button,
  Card,
  EmptyState,
  Input,
  Label,
  Separator,
  TextArea,
} from "@heroui/react";
import { useRouter } from "@/i18n/navigation";
import { useCart } from "@/components/providers/CartProvider";
import { createOrderSchema } from "@/lib/validators/order";
import { formatPrice, pickLocale } from "@/lib/utils/format";
import type { Locale } from "@/lib/types/storefront";

export function CheckoutFormClient({
  currency,
  defaultShippingFee,
  freeShippingThreshold,
}: {
  currency: string;
  defaultShippingFee: number;
  freeShippingThreshold: number;
}) {
  const t = useTranslations("checkout");
  const cartT = useTranslations("cart");
  const rootT = useTranslations();
  const locale = useLocale() as Locale;
  const router = useRouter();
  const { items, subtotal, clearCart } = useCart();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const idempotencyRef = useRef<string>("");

  const getOrCreateIdempotencyKey = () => {
    if (idempotencyRef.current) return idempotencyRef.current;
    const keyName = "atelier_checkout_idempotency";
    let existing = window.sessionStorage.getItem(keyName);
    if (!existing) {
      existing = `chk-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      window.sessionStorage.setItem(keyName, existing);
    }
    idempotencyRef.current = existing;
    return existing;
  };

  const customShippingPrices = items
    .map((i) => i.shippingPrice)
    .filter((v): v is number => typeof v === "number" && v >= 0);
  const effectiveShipping =
    customShippingPrices.length > 0
      ? Math.max(...customShippingPrices)
      : defaultShippingFee;
  const shippingFee =
    items.length === 0
      ? 0
      : subtotal >= freeShippingThreshold
        ? 0
        : effectiveShipping;
  const total = subtotal + shippingFee;

  if (items.length === 0) {
    return (
      <div className="atelier-container py-16">
        <EmptyState className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-20 text-center">
          <ShoppingBag className="mx-auto mb-3 h-8 w-8 text-[var(--ink-muted)]" />
          <h1 className="text-2xl font-semibold">{t("emptyCartTitle")}</h1>
          <p className="mt-2 text-sm text-[var(--ink-muted)]">
            {t("emptyCartDesc")}
          </p>
          <Button
            variant="primary"
            className="mt-6 rounded-full"
            onPress={() => router.push("/shop")}
          >
            {cartT("continueShopping")}
          </Button>
        </EmptyState>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setServerError(null);

    const payload = {
      fullName,
      phone,
      whatsapp: whatsapp.trim() || undefined,
      city,
      address,
      notes: notes.trim() || undefined,
      locale,
      idempotencyKey: getOrCreateIdempotencyKey(),
      items: items.map((i) => ({
        productId: i.productId,
        variantId: i.variantId,
        size: i.size,
        color: i.color,
        selectedOptions: (i.selectedOptions || []).map((o) => ({
          groupId: o.groupId,
          choiceId: o.choiceId,
        })),
        quantity: i.quantity,
      })),
    };

    const parsed = createOrderSchema.safeParse(payload);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message.startsWith("validation.")
            ? rootT(issue.message as Parameters<typeof rootT>[0])
            : issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const data = await res.json();
      if (!res.ok) {
        setServerError(data.error || t("errorGeneric"));
        return;
      }

      window.sessionStorage.removeItem("atelier_checkout_idempotency");
      clearCart();
      if (data.order.whatsappUrl) {
        window.open(data.order.whatsappUrl, "_blank", "noopener,noreferrer");
      }
      router.push(`/orders/${data.order.orderNumber}`);
    } catch {
      setServerError(t("errorGeneric"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="atelier-container py-10 md:py-14">
      <div className="mb-8 border-b border-[var(--border-hairline)] pb-6">
        <h1 className="text-3xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">{t("subtitle")}</p>
      </div>

      {serverError && (
        <Alert status="danger" className="mb-6">
          <Alert.Content>
            <Alert.Description>{serverError}</Alert.Description>
          </Alert.Content>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-12">
        <Card className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 lg:col-span-7">
          <Card.Header className="pb-4">
            <Card.Title className="text-lg font-semibold">
              {t("shippingDetails")}
            </Card.Title>
          </Card.Header>
          <Card.Content className="space-y-4">
            <div className="space-y-1.5">
              <Label>{t("fullName")} *</Label>
              <Input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={t("fullNamePlaceholder")}
                fullWidth
              />
              {fieldErrors.fullName && (
                <p className="text-xs text-red-600">{fieldErrors.fullName}</p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{t("phone")} *</Label>
                <Input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t("phonePlaceholder")}
                  fullWidth
                />
                {fieldErrors.phone && (
                  <p className="text-xs text-red-600">{fieldErrors.phone}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>{t("whatsapp")}</Label>
                <Input
                  type="tel"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder={t("whatsappPlaceholder")}
                  fullWidth
                />
                {fieldErrors.whatsapp && (
                  <p className="text-xs text-red-600">{fieldErrors.whatsapp}</p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>{t("city")} *</Label>
              <Input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder={t("cityPlaceholder")}
                fullWidth
              />
              {fieldErrors.city && (
                <p className="text-xs text-red-600">{fieldErrors.city}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>{t("address")} *</Label>
              <TextArea
                rows={3}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={t("addressPlaceholder")}
                fullWidth
              />
              {fieldErrors.address && (
                <p className="text-xs text-red-600">{fieldErrors.address}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>{t("notes")}</Label>
              <TextArea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t("notesPlaceholder")}
                fullWidth
              />
              {fieldErrors.notes && (
                <p className="text-xs text-red-600">{fieldErrors.notes}</p>
              )}
            </div>
          </Card.Content>
        </Card>

        <div className="lg:col-span-5">
          <Card className="sticky top-24 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
            <Card.Header className="pb-4">
              <Card.Title className="text-lg font-semibold">
                {t("orderSummary")}
              </Card.Title>
            </Card.Header>
            <Card.Content className="space-y-4">
              <div className="max-h-72 space-y-3 overflow-y-auto pe-1">
                {items.map((item) => (
                  <div
                    key={`${item.productId}-${item.size}-${item.color}`}
                    className="flex items-center gap-3"
                  >
                    <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-lg bg-neutral-100">
                      <Image
                        src={item.image}
                        alt={pickLocale(item.name, locale)}
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    </div>
                    <div className="flex-1 text-xs">
                      <p className="font-medium text-[var(--ink-primary)]">
                        {pickLocale(item.name, locale)}
                      </p>
                      <p className="text-[var(--ink-muted)]">
                        {item.size} · {item.color} × {item.quantity}
                      </p>
                    </div>
                    <p className="text-sm font-semibold">
                      {formatPrice(
                        item.unitPrice * item.quantity,
                        locale,
                        currency
                      )}
                    </p>
                  </div>
                ))}
              </div>

              <Separator />

              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-[var(--ink-muted)]">
                  <span>{cartT("subtotal")}</span>
                  <span>{formatPrice(subtotal, locale, currency)}</span>
                </div>
                <div className="flex justify-between text-[var(--ink-muted)]">
                  <span>{cartT("shipping")}</span>
                  <span>
                    {shippingFee === 0
                      ? cartT("freeShipping")
                      : formatPrice(shippingFee, locale, currency)}
                  </span>
                </div>
                <Separator />
                <div className="flex justify-between text-base font-semibold">
                  <span>{cartT("total")}</span>
                  <span>{formatPrice(total, locale, currency)}</span>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl bg-[var(--bg-canvas)] p-3 text-xs text-[var(--ink-muted)]">
                <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ink-primary)]" />
                <span>{t("whatsappNotice")}</span>
              </div>

              <Button
                type="submit"
                variant="primary"
                fullWidth
                size="lg"
                isDisabled={isSubmitting}
                className="rounded-full"
              >
                {isSubmitting ? t("submitting") : t("placeOrder")}
              </Button>
            </Card.Content>
          </Card>
        </div>
      </form>
    </div>
  );
}
