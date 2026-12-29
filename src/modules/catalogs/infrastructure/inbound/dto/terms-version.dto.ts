import { z } from 'zod';
import type { TermsVersion } from '../../../domain/terms-version.js';

export const publishTermsVersionSchema = z.strictObject({
  version: z.string().trim().min(1).max(20),
  documentUrl: z.url({ protocol: /^https$/ }).max(500),
  contentHash: z.string().regex(/^[0-9a-f]{64}$/),
});
export type PublishTermsVersionDto = z.infer<typeof publishTermsVersionSchema>;

export interface TermsVersionDto {
  readonly id: string;
  readonly version: string;
  readonly documentUrl: string;
  readonly contentHash: string;
  readonly publishedAt: string;
}

export interface TermsVersionListDto {
  readonly items: readonly (TermsVersionDto & { readonly current: boolean })[];
}

export function toTermsVersionDto(v: TermsVersion): TermsVersionDto {
  return {
    id: v.id,
    version: v.version,
    documentUrl: v.documentUrl,
    contentHash: v.contentHash,
    publishedAt: v.publishedAt.toISOString(),
  };
}

export function toTermsVersionListDto(r: {
  versions: TermsVersion[];
  currentId: string | null;
}): TermsVersionListDto {
  return {
    items: r.versions.map((v) => ({
      ...toTermsVersionDto(v),
      current: r.currentId !== null && v.id === r.currentId,
    })),
  };
}
