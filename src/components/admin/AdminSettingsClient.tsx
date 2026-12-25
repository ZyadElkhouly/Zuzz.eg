"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  Button,
  Card,
  Input,
  Label,
  ListBox,
  Select,
  Switch,
  toast,
} from "@heroui/react";
import type { StoreSettingsDTO } from "@/lib/types/storefront";

export function AdminSettingsClient({
  initialSettings,
}: {
  initialSettings: StoreSettingsDTO;
}) {
  const t = useTranslations("admin.settings");
  const commonT = useTranslations("admin.common");

  const [storeNameEn, setStoreNameEn] = useState(initialSettings.storeName.en);
  const [storeNameAr, setStoreNameAr] = useState(initialSettings.storeName.ar);
  const [taglineEn, setTaglineEn] = useState(initialSettings.tagline.en);
  const [taglineAr, setTaglineAr] = useState(initialSettings.tagline.ar);
  const [logoUrl, setLogoUrl] = useState(initialSettings.logoUrl || "");
  const [whatsappNumber, setWhatsappNumber] = useState(
    initialSettings.whatsappNumber
  );
  const [supportEmail, setSupportEmail] = useState(
    initialSettings.supportEmail
  );
  const [supportPhone, setSupportPhone] = useState(
    initialSettings.supportPhone
  );
  const [addressEn, setAddressEn] = useState(initialSettings.address.en);
  const [addressAr, setAddressAr] = useState(initialSettings.address.ar);
  const [currency, setCurrency] = useState(initialSettings.currency);
  const [currencySymbolEn, setCurrencySymbolEn] = useState(
    initialSettings.currencySymbol.en
  );
  const [currencySymbolAr, setCurrencySymbolAr] = useState(
    initialSettings.currencySymbol.ar
  );
  const [timezone, setTimezone] = useState(initialSettings.timezone);
  const [invoicePrefix, setInvoicePrefix] = useState(
    initialSettings.invoicePrefix
  );
  const [customerCodePrefix, setCustomerCodePrefix] = useState(
    initialSettings.customerCodePrefix
  );
  const [defaultShippingFee, setDefaultShippingFee] = useState(
    String(initialSettings.defaultShippingFee)
  );
  const [freeShippingThreshold, setFreeShippingThreshold] = useState(
    String(initialSettings.freeShippingThreshold)
  );
  const [defaultInvoiceLanguage, setDefaultInvoiceLanguage] = useState<
    "en" | "ar"
  >(initialSettings.defaultInvoiceLanguage);
  const [taxEnabled, setTaxEnabled] = useState(initialSettings.taxEnabled);
  const [taxRate, setTaxRate] = useState(String(initialSettings.taxRate));
  const [taxLabelEn, setTaxLabelEn] = useState(initialSettings.taxLabel.en);
  const [taxLabelAr, setTaxLabelAr] = useState(initialSettings.taxLabel.ar);
  const [instagramUrl, setInstagramUrl] = useState(
    initialSettings.instagramUrl || ""
  );
  const [facebookUrl, setFacebookUrl] = useState(
    initialSettings.facebookUrl || ""
  );
  const [tiktokUrl, setTiktokUrl] = useState(initialSettings.tiktokUrl || "");
  const [whatsappUrl, setWhatsappUrl] = useState(
    initialSettings.whatsappUrl || ""
  );
  const [youtubeUrl, setYoutubeUrl] = useState(
    initialSettings.youtubeUrl || ""
  );
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeNameEn,
          storeNameAr,
          taglineEn,
          taglineAr,
          logoUrl,
          whatsappNumber,
          supportEmail,
          supportPhone,
          addressEn,
          addressAr,
          currency,
          currencySymbolEn,
          currencySymbolAr,
          timezone,
          invoicePrefix,
          customerCodePrefix,
          defaultShippingFee: Number(defaultShippingFee),
          freeShippingThreshold: Number(freeShippingThreshold),
          defaultInvoiceLanguage,
          taxEnabled,
          taxRate: Number(taxRate),
          taxLabelEn,
          taxLabelAr,
          instagramUrl,
          facebookUrl,
          tiktokUrl,
          whatsappUrl,
          youtubeUrl,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      toast.success(t("saved"));
    } catch {
      toast.danger(commonT("error"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">{t("subtitle")}</p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <Card className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
          <Card.Content className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <Label className="text-xs">{t("storeNameEn")}</Label>
              <Input
                value={storeNameEn}
                onChange={(e) => setStoreNameEn(e.target.value)}
                required
                fullWidth
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">{t("storeNameAr")}</Label>
              <Input
                value={storeNameAr}
                onChange={(e) => setStoreNameAr(e.target.value)}
                required
                fullWidth
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">{t("taglineEn")}</Label>
              <Input
                value={taglineEn}
                onChange={(e) => setTaglineEn(e.target.value)}
                fullWidth
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">{t("taglineAr")}</Label>
              <Input
                value={taglineAr}
                onChange={(e) => setTaglineAr(e.target.value)}
                fullWidth
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label className="text-xs">{t("logoUrl")}</Label>
              <Input
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://..."
                fullWidth
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs">{t("whatsappNumber")}</Label>
              <Input
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                required
                fullWidth
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">{t("supportPhone")}</Label>
              <Input
                value={supportPhone}
                onChange={(e) => setSupportPhone(e.target.value)}
                required
                fullWidth
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">{t("supportEmail")}</Label>
              <Input
                type="email"
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                required
                fullWidth
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">{t("timezone")}</Label>
              <Input
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                placeholder="Asia/Riyadh"
                required
                fullWidth
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">{t("addressEn")}</Label>
              <Input
                value={addressEn}
                onChange={(e) => setAddressEn(e.target.value)}
                fullWidth
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">{t("addressAr")}</Label>
              <Input
                value={addressAr}
                onChange={(e) => setAddressAr(e.target.value)}
                fullWidth
              />
            </div>
          </Card.Content>
        </Card>

        <Card className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
          <Card.Content className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1">
              <Label className="text-xs">{t("currency")}</Label>
              <Input
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                required
                fullWidth
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">{t("currencySymbolEn")}</Label>
              <Input
                value={currencySymbolEn}
                onChange={(e) => setCurrencySymbolEn(e.target.value)}
                required
                fullWidth
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">{t("currencySymbolAr")}</Label>
              <Input
                value={currencySymbolAr}
                onChange={(e) => setCurrencySymbolAr(e.target.value)}
                required
                fullWidth
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs">{t("invoicePrefix")}</Label>
              <Input
                value={invoicePrefix}
                onChange={(e) => setInvoicePrefix(e.target.value)}
                required
                fullWidth
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">{t("customerCodePrefix")}</Label>
              <Input
                value={customerCodePrefix}
                onChange={(e) => setCustomerCodePrefix(e.target.value)}
                required
                fullWidth
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">{t("defaultInvoiceLanguage")}</Label>
              <Select
                selectedKey={defaultInvoiceLanguage}
                onSelectionChange={(k) =>
                  k && setDefaultInvoiceLanguage(String(k) as "en" | "ar")
                }
                fullWidth
              >
                <Select.Trigger>
                  <Select.Value />
                  <Select.Indicator />
                </Select.Trigger>
                <Select.Popover>
                  <ListBox>
                    <ListBox.Item id="en" textValue="English">
                      English
                    </ListBox.Item>
                    <ListBox.Item id="ar" textValue="العربية">
                      العربية
                    </ListBox.Item>
                  </ListBox>
                </Select.Popover>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">{t("defaultShippingFee")}</Label>
              <Input
                type="number"
                min={0}
                value={defaultShippingFee}
                onChange={(e) => setDefaultShippingFee(e.target.value)}
                required
                fullWidth
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">{t("freeShippingThreshold")}</Label>
              <Input
                type="number"
                min={0}
                value={freeShippingThreshold}
                onChange={(e) => setFreeShippingThreshold(e.target.value)}
                required
                fullWidth
              />
            </div>
          </Card.Content>
        </Card>

        <Card className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
          <Card.Content className="space-y-4">
            <Switch isSelected={taxEnabled} onChange={setTaxEnabled}>
              <span className="text-sm font-medium">{t("taxEnabled")}</span>
            </Switch>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1">
                <Label className="text-xs">{t("taxRate")}</Label>
                <Input
                  type="number"
                  step="0.01"
                  min={0}
                  max={100}
                  value={taxRate}
                  onChange={(e) => setTaxRate(e.target.value)}
                  fullWidth
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">{t("taxLabelEn")}</Label>
                <Input
                  value={taxLabelEn}
                  onChange={(e) => setTaxLabelEn(e.target.value)}
                  fullWidth
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">{t("taxLabelAr")}</Label>
                <Input
                  value={taxLabelAr}
                  onChange={(e) => setTaxLabelAr(e.target.value)}
                  fullWidth
                />
              </div>
            </div>
          </Card.Content>
        </Card>

        <Card className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
          <Card.Content className="space-y-4">
            <p className="text-sm font-semibold">{t("socialMediaTitle")}</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <Label className="text-xs">Instagram URL</Label>
                <Input
                  type="url"
                  value={instagramUrl}
                  onChange={(e) => setInstagramUrl(e.target.value)}
                  placeholder="https://instagram.com/..."
                  fullWidth
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Facebook URL</Label>
                <Input
                  type="url"
                  value={facebookUrl}
                  onChange={(e) => setFacebookUrl(e.target.value)}
                  placeholder="https://facebook.com/..."
                  fullWidth
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">TikTok URL</Label>
                <Input
                  type="url"
                  value={tiktokUrl}
                  onChange={(e) => setTiktokUrl(e.target.value)}
                  placeholder="https://tiktok.com/@..."
                  fullWidth
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">WhatsApp URL</Label>
                <Input
                  type="url"
                  value={whatsappUrl}
                  onChange={(e) => setWhatsappUrl(e.target.value)}
                  placeholder="https://wa.me/..."
                  fullWidth
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label className="text-xs">YouTube URL</Label>
                <Input
                  type="url"
                  value={youtubeUrl}
                  onChange={(e) => setYoutubeUrl(e.target.value)}
                  placeholder="https://youtube.com/@..."
                  fullWidth
                />
              </div>
            </div>
          </Card.Content>
        </Card>

        <Button type="submit" variant="primary" size="lg" isDisabled={isSaving}>
          {t("save")}
        </Button>
      </form>
    </div>
  );
}
