import { z } from "zod";

export const contactFormSchema = z.object({
  name: z.string().trim().min(2, "validation.fullNameMin").max(120),
  email: z.string().trim().email("validation.emailInvalid"),
  phone: z.string().trim().max(30).optional(),
  subject: z.string().trim().min(3, "validation.subjectMin").max(160),
  message: z.string().trim().min(10, "validation.messageMin").max(2000),
});

export type ContactFormInput = z.infer<typeof contactFormSchema>;
