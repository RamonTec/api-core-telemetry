import { Industry } from '../../../domain/industry.js';
import {
  createIndustrySchema,
  industryIdParamsSchema,
  toIndustryDto,
  toPublicIndustryDto,
  updateIndustrySchema,
} from './industry.dto.js';

describe('industry.dto', () => {
  describe('industryIdParamsSchema', () => {
    it('accepts valid RFC 4122 UUID', () => {
      const validUuid = 'a0000000-0000-4000-8000-000000000000';
      const result = industryIdParamsSchema.safeParse({
        industryId: validUuid,
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual({ industryId: validUuid });
      }
    });

    it('rejects invalid UUID or extra fields', () => {
      expect(
        industryIdParamsSchema.safeParse({ industryId: 'not-a-uuid' }).success,
      ).toBe(false);
      expect(
        industryIdParamsSchema.safeParse({
          industryId: 'a0000000-0000-4000-8000-000000000000',
          extra: 'bad',
        }).success,
      ).toBe(false);
    });
  });

  describe('createIndustrySchema', () => {
    it('AC-8: rejects unknown fields (e.g. active, id)', () => {
      expect(
        createIndustrySchema.safeParse({
          code: 'SEC-01',
          name: 'Construcción',
          active: true,
        }).success,
      ).toBe(false);

      expect(
        createIndustrySchema.safeParse({
          code: 'SEC-01',
          name: 'Construcción',
          id: 'a0000000-0000-4000-8000-000000000000',
        }).success,
      ).toBe(false);
    });

    it('AC-8: rejects lowercase code and 1-character name', () => {
      expect(
        createIndustrySchema.safeParse({
          code: 'sec-01',
          name: 'Construcción',
        }).success,
      ).toBe(false);

      expect(
        createIndustrySchema.safeParse({
          code: 'SEC-01',
          name: 'C',
        }).success,
      ).toBe(false);
    });

    it('AC-8: trims whitespace and accepts valid payload', () => {
      const result = createIndustrySchema.safeParse({
        code: '  SEC-01  ',
        name: '  Construcción  ',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual({
          code: 'SEC-01',
          name: 'Construcción',
        });
      }
    });
  });

  describe('updateIndustrySchema', () => {
    it('rejects empty object {}', () => {
      const result = updateIndustrySchema.safeParse({});
      expect(result.success).toBe(false);
    });

    it('rejects code or unknown fields', () => {
      expect(
        updateIndustrySchema.safeParse({
          name: 'Nuevo Nombre',
          code: 'SEC-NEW',
        }).success,
      ).toBe(false);

      expect(
        updateIndustrySchema.safeParse({
          active: false,
          unknownField: true,
        }).success,
      ).toBe(false);
    });

    it('accepts name only, active only, or both', () => {
      expect(updateIndustrySchema.safeParse({ name: 'Nuevo' }).success).toBe(
        true,
      );
      expect(updateIndustrySchema.safeParse({ active: false }).success).toBe(
        true,
      );
      expect(
        updateIndustrySchema.safeParse({ name: 'Nuevo', active: true }).success,
      ).toBe(true);
    });
  });

  describe('mappers', () => {
    it('toPublicIndustryDto returns only id, code, name', () => {
      const industry = Industry.create({
        id: 'a0000000-0000-4000-8000-000000000000',
        code: 'SEC-01',
        name: 'Construcción',
      });
      const dto = toPublicIndustryDto(industry);
      expect(dto).toEqual({
        id: 'a0000000-0000-4000-8000-000000000000',
        code: 'SEC-01',
        name: 'Construcción',
      });
      expect('active' in dto).toBe(false);
    });

    it('toIndustryDto returns id, code, name, active without extra fields', () => {
      const industry = Industry.create({
        id: 'a0000000-0000-4000-8000-000000000000',
        code: 'SEC-01',
        name: 'Construcción',
      }).setActive(false);
      const dto = toIndustryDto(industry);
      expect(dto).toEqual({
        id: 'a0000000-0000-4000-8000-000000000000',
        code: 'SEC-01',
        name: 'Construcción',
        active: false,
      });
    });
  });
});
