"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Lock } from "lucide-react";
import { Alert, Button, Card, Input, Label } from "@heroui/react";
import { useRouter } from "@/i18n/navigation";

export default function AdminLoginPage() {
  const t = useTranslations("admin.auth");
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        setError(t("invalidCredentials"));
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError(t("invalidCredentials"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="atelier-container flex min-h-[75vh] items-center justify-center py-12">
      <Card className="w-full max-w-md rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8">
        <Card.Header className="space-y-2 pb-6 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--ink-primary)] text-white">
            <Lock className="h-5 w-5" />
          </div>
          <Card.Title className="text-2xl font-semibold">
            {t("loginTitle")}
          </Card.Title>
          <Card.Description className="text-sm text-[var(--ink-muted)]">
            {t("loginSubtitle")}
          </Card.Description>
        </Card.Header>

        <Card.Content className="space-y-5">
          {error && (
            <Alert status="danger">
              <Alert.Content>
                <Alert.Description>{error}</Alert.Description>
              </Alert.Content>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label>{t("email")}</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                fullWidth
              />
            </div>

            <div className="space-y-1.5">
              <Label>{t("password")}</Label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                fullWidth
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              fullWidth
              size="lg"
              isDisabled={isLoading}
              className="rounded-full"
            >
              {isLoading ? t("signingIn") : t("signIn")}
            </Button>
          </form>
        </Card.Content>
      </Card>
    </div>
  );
}
