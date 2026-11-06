import { z } from 'zod';
import type { Industry } from '../../../domain/industry.js';

export const industryIdParamsSchema = z.strictObject({
  industryId: z.uuid(),
});
export type IndustryIdParamsDto = z.infer<typeof industryIdParamsSchema>;

export const createIndustrySchema = z.strictObject({
  code: z
    .string()
    .trim()
    .min(1)
    .max(20)
    .regex(/^[0-9A-Z.-]+$/),
  name: z.string().trim().min(2).max(120),
});
export type CreateIndustryDto = z.infer<typeof createIndustrySchema>;

export const updateIndustrySchema = z
  .strictObject({
    name: z.string().trim().min(2).max(120).optional(),
    active: z.boolean().optional(),
  })
  .refine((v) => v.name !== undefined || v.active !== undefined, {
    message: 'name or active is required',
  });
export type UpdateIndustryDto = z.infer<typeof updateIndustrySchema>;

export interface PublicIndustryDto {
  readonly id: string;
  readonly code: string;
  readonly name: string;
}

export interface IndustryDto extends PublicIndustryDto {
  readonly active: boolean;
}

export function toPublicIndustryDto(i: Industry): PublicIndustryDto {
  return {
    id: i.id,
    code: i.code,
    name: i.name,
  };
}

export function toIndustryDto(i: Industry): IndustryDto {
  return {
    id: i.id,
    code: i.code,
    name: i.name,
    active: i.active,
  };
}
