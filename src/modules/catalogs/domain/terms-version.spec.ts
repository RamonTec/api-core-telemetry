import { ValidationError } from '../../../shared/domain/validation.error.js';
import { TermsVersion } from './terms-version.js';

describe('TermsVersion', () => {
  const validId = '0192e22c-7b0f-7848-8422-54a8e64c3c31';
  const validHash =
    'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
  const validUrl = 'https://legal.telemetry.example.com/terms/v1.0.pdf';
  const validDate = new Date('2026-01-15T10:00:00.000Z');

  describe('publish and invariants', () => {
    it('AC-11: TermsVersion.publish with valid data preserves publishedAt and values with trimmed version', () => {
      const terms = TermsVersion.publish({
        id: validId,
        version: '  v1.0.0  ',
        documentUrl: validUrl,
        contentHash: validHash,
        publishedAt: validDate,
      });

      expect(terms.id).toBe(validId);
      expect(terms.version).toBe('v1.0.0');
      expect(terms.documentUrl).toBe(validUrl);
      expect(terms.contentHash).toBe(validHash);
      expect(terms.publishedAt.getTime()).toBe(validDate.getTime());
    });

    it('AC-12: invalid documentUrl (http://, relative, or > 500 chars) throws ValidationError with path "documentUrl"', () => {
      // http protocol
      try {
        TermsVersion.publish({
          id: validId,
          version: 'v1.0',
          documentUrl: 'http://legal.example.com/terms.pdf',
          contentHash: validHash,
          publishedAt: validDate,
        });
        expect.unreachable('Should have thrown ValidationError');
      } catch (err) {
        expect(err).toBeInstanceOf(ValidationError);
        const valErr = err as ValidationError;
        expect(valErr.details).toContainEqual(
          expect.objectContaining({ path: 'documentUrl' }),
        );
      }

      // relative url
      try {
        TermsVersion.publish({
          id: validId,
          version: 'v1.0',
          documentUrl: '/terms/v1.0.pdf',
          contentHash: validHash,
          publishedAt: validDate,
        });
        expect.unreachable('Should have thrown ValidationError');
      } catch (err) {
        expect(err).toBeInstanceOf(ValidationError);
        const valErr = err as ValidationError;
        expect(valErr.details).toContainEqual(
          expect.objectContaining({ path: 'documentUrl' }),
        );
      }

      // > 500 chars
      const longUrl = 'https://example.com/' + 'a'.repeat(485);
      expect(longUrl.length).toBeGreaterThan(500);
      try {
        TermsVersion.publish({
          id: validId,
          version: 'v1.0',
          documentUrl: longUrl,
          contentHash: validHash,
          publishedAt: validDate,
        });
        expect.unreachable('Should have thrown ValidationError');
      } catch (err) {
        expect(err).toBeInstanceOf(ValidationError);
        const valErr = err as ValidationError;
        expect(valErr.details).toContainEqual(
          expect.objectContaining({ path: 'documentUrl' }),
        );
      }
    });

    it('AC-12: invalid contentHash (uppercase, length 63/65, non-hex) throws ValidationError with path "contentHash"', () => {
      // Uppercase letters
      const uppercaseHash = validHash.toUpperCase();
      try {
        TermsVersion.publish({
          id: validId,
          version: 'v1.0',
          documentUrl: validUrl,
          contentHash: uppercaseHash,
          publishedAt: validDate,
        });
        expect.unreachable('Should have thrown ValidationError');
      } catch (err) {
        expect(err).toBeInstanceOf(ValidationError);
        const valErr = err as ValidationError;
        expect(valErr.details).toContainEqual(
          expect.objectContaining({ path: 'contentHash' }),
        );
      }

      // 63 characters
      try {
        TermsVersion.publish({
          id: validId,
          version: 'v1.0',
          documentUrl: validUrl,
          contentHash: validHash.slice(0, 63),
          publishedAt: validDate,
        });
        expect.unreachable('Should have thrown ValidationError');
      } catch (err) {
        expect(err).toBeInstanceOf(ValidationError);
        const valErr = err as ValidationError;
        expect(valErr.details).toContainEqual(
          expect.objectContaining({ path: 'contentHash' }),
        );
      }

      // 65 characters
      try {
        TermsVersion.publish({
          id: validId,
          version: 'v1.0',
          documentUrl: validUrl,
          contentHash: validHash + 'a',
          publishedAt: validDate,
        });
        expect.unreachable('Should have thrown ValidationError');
      } catch (err) {
        expect(err).toBeInstanceOf(ValidationError);
        const valErr = err as ValidationError;
        expect(valErr.details).toContainEqual(
          expect.objectContaining({ path: 'contentHash' }),
        );
      }

      // Non-hex characters
      const nonHexHash = validHash.slice(0, 63) + 'z';
      try {
        TermsVersion.publish({
          id: validId,
          version: 'v1.0',
          documentUrl: validUrl,
          contentHash: nonHexHash,
          publishedAt: validDate,
        });
        expect.unreachable('Should have thrown ValidationError');
      } catch (err) {
        expect(err).toBeInstanceOf(ValidationError);
        const valErr = err as ValidationError;
        expect(valErr.details).toContainEqual(
          expect.objectContaining({ path: 'contentHash' }),
        );
      }
    });

    it('AC-12: invalid version (empty or > 20 chars) throws ValidationError with path "version"', () => {
      // Empty / whitespace
      try {
        TermsVersion.publish({
          id: validId,
          version: '   ',
          documentUrl: validUrl,
          contentHash: validHash,
          publishedAt: validDate,
        });
        expect.unreachable('Should have thrown ValidationError');
      } catch (err) {
        expect(err).toBeInstanceOf(ValidationError);
        const valErr = err as ValidationError;
        expect(valErr.details).toContainEqual(
          expect.objectContaining({ path: 'version' }),
        );
      }

      // > 20 characters
      try {
        TermsVersion.publish({
          id: validId,
          version: 'v12345678901234567890',
          documentUrl: validUrl,
          contentHash: validHash,
          publishedAt: validDate,
        });
        expect.unreachable('Should have thrown ValidationError');
      } catch (err) {
        expect(err).toBeInstanceOf(ValidationError);
        const valErr = err as ValidationError;
        expect(valErr.details).toContainEqual(
          expect.objectContaining({ path: 'version' }),
        );
      }
    });

    it('collects multiple validation issues when multiple fields are invalid', () => {
      try {
        TermsVersion.publish({
          id: validId,
          version: '',
          documentUrl: 'invalid-url',
          contentHash: 'bad-hash',
          publishedAt: validDate,
        });
        expect.unreachable('Should have thrown ValidationError');
      } catch (err) {
        expect(err).toBeInstanceOf(ValidationError);
        const valErr = err as ValidationError;
        expect(valErr.details).toContainEqual(
          expect.objectContaining({ path: 'version' }),
        );
        expect(valErr.details).toContainEqual(
          expect.objectContaining({ path: 'documentUrl' }),
        );
        expect(valErr.details).toContainEqual(
          expect.objectContaining({ path: 'contentHash' }),
        );
      }
    });
  });

  describe('restore', () => {
    it('restores valid terms version', () => {
      const terms = TermsVersion.restore({
        id: validId,
        version: '  v1.0.0  ',
        documentUrl: validUrl,
        contentHash: validHash,
        publishedAt: validDate,
      });

      expect(terms.id).toBe(validId);
      expect(terms.version).toBe('v1.0.0');
      expect(terms.documentUrl).toBe(validUrl);
      expect(terms.contentHash).toBe(validHash);
      expect(terms.publishedAt.getTime()).toBe(validDate.getTime());
    });

    it('validates invariants on restore', () => {
      expect(() =>
        TermsVersion.restore({
          id: validId,
          version: '',
          documentUrl: validUrl,
          contentHash: validHash,
          publishedAt: validDate,
        }),
      ).toThrow(ValidationError);
    });
  });
});
