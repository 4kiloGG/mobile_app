import { z } from 'zod';
import { academicYearEnum, departmentEnum } from './profile';

export const familyMemberSchema = z.object({
  id: z.number(),
  user_id: z.string(),
  profile_id: z.number().optional().nullable(),
  academic_year: academicYearEnum.nullable().optional(),
  department: departmentEnum.nullable().optional(),
  is_leader: z.boolean().default(false),
  joined_at: z.iso.datetime().optional(),
});
export type FamilyMember = z.infer<typeof familyMemberSchema>;

export const apostleSchema = z.object({
  id: z.number(),
  user_id: z.string(),
  profile_id: z.number().optional().nullable(),
  assigned_at: z.iso.datetime().optional(),
});
export type Apostle = z.infer<typeof apostleSchema>;

export const familySchema = z.object({
  id: z.number(),
  code: z.string(),
  name: z.string().optional().nullable(),
  created_at: z.iso.datetime().optional(),
});
export type Family = z.infer<typeof familySchema>;

export const familyWithMembersSchema = familySchema.extend({
  members: z.array(familyMemberSchema),
  apostles: z.array(apostleSchema).optional().default([]),
});
export type FamilyWithMembers = z.infer<typeof familyWithMembersSchema>;

export const myFamilyResponseSchema = z.object({
  family: familyWithMembersSchema.nullable(),
});
export type MyFamilyResponse = z.infer<typeof myFamilyResponseSchema>;
