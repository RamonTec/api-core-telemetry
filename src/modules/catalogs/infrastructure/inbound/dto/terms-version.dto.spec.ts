import { TermsVersion } from '../../../domain/terms-version.js';
import {
  publishTermsVersionSchema,
  toTermsVersionDto,
  toTermsVersionListDto,
} from './terms-version.dto.js';

describe('terms-version.dto', () => {
  describe('publishTermsVersionSchema', () => {
    const validPayload = {
      version: '2026.1',
      documentUrl: 'https://legal.example.com/terms.pdf',
      contentHash: 'a'.repeat(64),
    };

    it('accepts valid payload and trims version', () => {
      const result = publishTermsVersionSchema.safeParse({
        ...validPayload,
        version: '  2026.1  ',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual(validPayload);
      }
    });

    it('AC-12: rejects http:// protocol in documentUrl', () => {
      const result = publishTermsVersionSchema.safeParse({
        ...validPayload,
        documentUrl: 'http://legal.example.com/terms.pdf',
      });
      expect(result.success).toBe(false);
    });

    it('AC-12: rejects documentUrl longer than 500 characters', () => {
      const result = publishTermsVersionSchema.safeParse({
        ...validPayload,
        documentUrl: 'https://legal.example.com/' + 'a'.repeat(500),
      });
      expect(result.success).toBe(false);
    });

    it('AC-12: rejects non-hex, uppercase, or non-64 length contentHash', () => {
      expect(
        publishTermsVersionSchema.safeParse({
          ...validPayload,
          contentHash: 'A'.repeat(64),
        }).success,
      ).toBe(false);

      expect(
        publishTermsVersionSchema.safeParse({
          ...validPayload,
          contentHash: 'z'.repeat(64),
        }).success,
      ).toBe(false);

      expect(
        publishTermsVersionSchema.safeParse({
          ...validPayload,
          contentHash: 'a'.repeat(63),
        }).success,
      ).toBe(false);
    });

    it('AC-12: rejects unknown fields like publishedAt or id', () => {
      expect(
        publishTermsVersionSchema.safeParse({
          ...validPayload,
          publishedAt: '2026-11-06T12:00:00.000Z',
        }).success,
      ).toBe(false);

      expect(
        publishTermsVersionSchema.safeParse({
          ...validPayload,
          id: 'a0000000-0000-4000-8000-000000000000',
        }).success,
      ).toBe(false);
    });
  });

  describe('mappers', () => {
    const publishedAt = new Date('2026-11-06T12:34:56.789Z');
    const version = TermsVersion.publish({
      id: 'a0000000-0000-4000-8000-000000000000',
      version: '2026.1',
      documentUrl: 'https://legal.example.com/terms.pdf',
      contentHash: 'a'.repeat(64),
      publishedAt,
    });

    it('toTermsVersionDto formats publishedAt as ISO 8601 UTC string', () => {
      const dto = toTermsVersionDto(version);
      expect(dto).toEqual({
        id: 'a0000000-0000-4000-8000-000000000000',
        version: '2026.1',
        documentUrl: 'https://legal.example.com/terms.pdf',
        contentHash: 'a'.repeat(64),
        publishedAt: '2026-11-06T12:34:56.789Z',
      });
    });

    it('toTermsVersionListDto marks current version correctly', () => {
      const v2 = TermsVersion.publish({
        id: 'b0000000-0000-4000-8000-000000000000',
        version: '2026.2',
        documentUrl: 'https://legal.example.com/terms-v2.pdf',
        contentHash: 'b'.repeat(64),
        publishedAt: new Date('2026-12-01T00:00:00.000Z'),
      });

      const listDto = toTermsVersionListDto({
        versions: [v2, version],
        currentId: v2.id,
      });

      expect(listDto).toEqual({
        items: [
          {
            id: v2.id,
            version: '2026.2',
            documentUrl: 'https://legal.example.com/terms-v2.pdf',
            contentHash: 'b'.repeat(64),
            publishedAt: '2026-12-01T00:00:00.000Z',
            current: true,
          },
          {
            id: version.id,
            version: '2026.1',
            documentUrl: 'https://legal.example.com/terms.pdf',
            contentHash: 'a'.repeat(64),
            publishedAt: '2026-11-06T12:34:56.789Z',
            current: false,
          },
        ],
      });
    });

    it('toTermsVersionListDto handles null currentId', () => {
      const listDto = toTermsVersionListDto({
        versions: [version],
        currentId: null,
      });

      expect(listDto.items[0]?.current).toBe(false);
    });
  });
});
