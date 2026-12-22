"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Alert, Button, Card, Input, Label, TextArea } from "@heroui/react";
import { contactFormSchema } from "@/lib/validators/contact";

export function ContactFormClient() {
  const t = useTranslations("contact");
  const rootT = useTranslations();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSending, setIsSending] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setSent(false);

    const parsed = contactFormSchema.safeParse({
      name,
      email,
      phone: phone.trim() || undefined,
      subject,
      message,
    });

    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!next[key]) {
          next[key] = issue.message.startsWith("validation.")
            ? rootT(issue.message as Parameters<typeof rootT>[0])
            : issue.message;
        }
      }
      setErrors(next);
      return;
    }

    setIsSending(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      if (res.ok) {
        setSent(true);
        setName("");
        setEmail("");
        setPhone("");
        setSubject("");
        setMessage("");
      }
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Card className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
      <Card.Header className="pb-4">
        <Card.Title className="text-lg font-semibold">
          {t("formTitle")}
        </Card.Title>
      </Card.Header>
      <Card.Content>
        {sent && (
          <Alert status="success" className="mb-5">
            <Alert.Content>
              <Alert.Title>{t("successTitle")}</Alert.Title>
              <Alert.Description>{t("successDesc")}</Alert.Description>
            </Alert.Content>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>{t("name")} *</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              fullWidth
            />
            {errors.name && (
              <p className="text-xs text-red-600">{errors.name}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>{t("email")} *</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                fullWidth
              />
              {errors.email && (
                <p className="text-xs text-red-600">{errors.email}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>{t("phone")}</Label>
              <Input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                fullWidth
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>{t("subject")} *</Label>
            <Input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              fullWidth
            />
            {errors.subject && (
              <p className="text-xs text-red-600">{errors.subject}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>{t("message")} *</Label>
            <TextArea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              fullWidth
            />
            {errors.message && (
              <p className="text-xs text-red-600">{errors.message}</p>
            )}
          </div>

          <Button
            type="submit"
            variant="primary"
            fullWidth
            isDisabled={isSending}
            className="rounded-full"
          >
            {isSending ? t("sending") : t("send")}
          </Button>
        </form>
      </Card.Content>
    </Card>
  );
}
