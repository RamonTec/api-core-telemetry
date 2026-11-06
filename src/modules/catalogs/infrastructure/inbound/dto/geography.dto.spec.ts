import type {
  Municipality,
  Parish,
  ParishDetail,
  State,
} from '../../../domain/geography.js';
import {
  municipalityIdParamsSchema,
  parishIdParamsSchema,
  stateIdParamsSchema,
  toMunicipalityDto,
  toParishDetailDto,
  toParishDto,
  toStateDto,
} from './geography.dto.js';

describe('geography.dto', () => {
  describe('stateIdParamsSchema', () => {
    it('coerces valid numeric string to integer', () => {
      const result = stateIdParamsSchema.safeParse({ stateId: '101' });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual({ stateId: 101 });
      }
    });

    it('rejects 0, negative numbers, abc, and numbers > 999999', () => {
      expect(stateIdParamsSchema.safeParse({ stateId: '0' }).success).toBe(
        false,
      );
      expect(stateIdParamsSchema.safeParse({ stateId: '-1' }).success).toBe(
        false,
      );
      expect(stateIdParamsSchema.safeParse({ stateId: 'abc' }).success).toBe(
        false,
      );
      expect(
        stateIdParamsSchema.safeParse({ stateId: '1000000' }).success,
      ).toBe(false);
    });

    it('rejects unexpected properties', () => {
      expect(
        stateIdParamsSchema.safeParse({ stateId: '1', extra: 'bad' }).success,
      ).toBe(false);
    });
  });

  describe('municipalityIdParamsSchema', () => {
    it('coerces valid municipalityId string', () => {
      const result = municipalityIdParamsSchema.safeParse({
        municipalityId: '2401',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual({ municipalityId: 2401 });
      }
    });

    it('rejects invalid municipalityId', () => {
      expect(
        municipalityIdParamsSchema.safeParse({ municipalityId: '0' }).success,
      ).toBe(false);
      expect(
        municipalityIdParamsSchema.safeParse({ municipalityId: 'abc' }).success,
      ).toBe(false);
      expect(
        municipalityIdParamsSchema.safeParse({ municipalityId: '1000000' })
          .success,
      ).toBe(false);
    });
  });

  describe('parishIdParamsSchema', () => {
    it('coerces valid parishId string', () => {
      const result = parishIdParamsSchema.safeParse({ parishId: '240101' });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual({ parishId: 240101 });
      }
    });

    it('rejects invalid parishId', () => {
      expect(parishIdParamsSchema.safeParse({ parishId: '0' }).success).toBe(
        false,
      );
      expect(parishIdParamsSchema.safeParse({ parishId: 'abc' }).success).toBe(
        false,
      );
      expect(
        parishIdParamsSchema.safeParse({ parishId: '1000000' }).success,
      ).toBe(false);
    });
  });

  describe('mappers', () => {
    it('toStateDto does not leak extra fields', () => {
      const state: State = {
        id: 24,
        isoCode: 'VE-A',
        name: 'Distrito Capital',
      };
      const dto = toStateDto(state);
      expect(dto).toEqual({
        id: 24,
        isoCode: 'VE-A',
        name: 'Distrito Capital',
      });
    });

    it('toMunicipalityDto does not leak extra fields', () => {
      const municipality: Municipality = {
        id: 2401,
        stateId: 24,
        name: 'Libertador',
      };
      const dto = toMunicipalityDto(municipality);
      expect(dto).toEqual({
        id: 2401,
        stateId: 24,
        name: 'Libertador',
      });
    });

    it('toParishDto does not leak extra fields', () => {
      const parish: Parish = {
        id: 240101,
        municipalityId: 2401,
        name: 'Altagracia',
      };
      const dto = toParishDto(parish);
      expect(dto).toEqual({
        id: 240101,
        municipalityId: 2401,
        name: 'Altagracia',
      });
    });

    it('toParishDetailDto builds combined structure without leaking extra fields', () => {
      const detail: ParishDetail = {
        parish: { id: 240101, municipalityId: 2401, name: 'Altagracia' },
        municipality: { id: 2401, stateId: 24, name: 'Libertador' },
        state: { id: 24, isoCode: 'VE-A', name: 'Distrito Capital' },
      };
      const dto = toParishDetailDto(detail);
      expect(dto).toEqual({
        id: 240101,
        municipalityId: 2401,
        name: 'Altagracia',
        municipality: {
          id: 2401,
          stateId: 24,
          name: 'Libertador',
        },
        state: {
          id: 24,
          isoCode: 'VE-A',
          name: 'Distrito Capital',
        },
      });
    });
  });
});
