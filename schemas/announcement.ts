import { z } from 'zod';

export const announcementSummarySchema = z.object({
  id: z.string(),
  title: z.string(),
  tags: z.array(z.string()).nullable().optional(),
  image_path: z.string().nullable().optional(),
  image_alt: z.string().nullable().optional(),
  created_at: z.string().optional(),
});

export const announcementDetailSchema = announcementSummarySchema.extend({
  body: z.string().optional(),
});

export type AnnouncementSummary = z.infer<typeof announcementSummarySchema>;
export type AnnouncementDetail = z.infer<typeof announcementDetailSchema>;

export const announcementCreateSchema = z.object({
  title: z.string().min(1),
  body: z.string().min(1),
  tags: z.array(z.string()).optional(),
  image_path: z.string().optional().nullable(),
  image_alt: z.string().optional().nullable(),
});

export const announcementUpdateSchema = announcementCreateSchema.partial();
