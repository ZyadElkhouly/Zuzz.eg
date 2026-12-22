import "server-only";

function getRequiredEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export const serverEnv = {
  get mongodbUri(): string {
    return getRequiredEnv("MONGODB_URI");
  },
  get authSecret(): string {
    return process.env.AUTH_SECRET || "dev-fallback-secret-change-in-production";
  },
  get whatsappBusinessNumber(): string {
    return process.env.WHATSAPP_BUSINESS_NUMBER || "+966500000000";
  },
  get appUrl(): string {
    return process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  },
};
