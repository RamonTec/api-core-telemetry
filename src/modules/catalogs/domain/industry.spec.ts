import { ValidationError } from '../../../shared/domain/validation.error.js';
import { Industry } from './industry.js';

describe('Industry', () => {
  const validId = '0192e22c-7b0f-7848-8422-54a8e64c3c31';

  describe('create and invariants', () => {
    it('AC-7: Industry.create with valid code and name returns an active industry with trimmed values', () => {
      const industry = Industry.create({
        id: validId,
        code: '  4923.1-A  ',
        name: '  Transporte de carga  ',
      });

      expect(industry.id).toBe(validId);
      expect(industry.code).toBe('4923.1-A');
      expect(industry.name).toBe('Transporte de carga');
      expect(industry.active).toBe(true);
    });

    it('AC-8: invalid code throws ValidationError with path "code"', () => {
      // Empty code
      expect(() =>
        Industry.create({ id: validId, code: '   ', name: 'Logística' }),
      ).toThrow(ValidationError);

      try {
        Industry.create({ id: validId, code: '   ', name: 'Logística' });
      } catch (err) {
        expect(err).toBeInstanceOf(ValidationError);
        const valErr = err as ValidationError;
        expect(valErr.details).toContainEqual(
          expect.objectContaining({ path: 'code' }),
        );
      }

      // Lowercase letters
      try {
        Industry.create({ id: validId, code: '4923a', name: 'Logística' });
      } catch (err) {
        expect(err).toBeInstanceOf(ValidationError);
        const valErr = err as ValidationError;
        expect(valErr.details).toContainEqual(
          expect.objectContaining({ path: 'code' }),
        );
      }

      // Characters outside [0-9A-Z.-]
      try {
        Industry.create({ id: validId, code: '4923_1', name: 'Logística' });
      } catch (err) {
        expect(err).toBeInstanceOf(ValidationError);
        const valErr = err as ValidationError;
        expect(valErr.details).toContainEqual(
          expect.objectContaining({ path: 'code' }),
        );
      }

      // Length > 20
      try {
        Industry.create({
          id: validId,
          code: '123456789012345678901',
          name: 'Logística',
        });
      } catch (err) {
        expect(err).toBeInstanceOf(ValidationError);
        const valErr = err as ValidationError;
        expect(valErr.details).toContainEqual(
          expect.objectContaining({ path: 'code' }),
        );
      }
    });

    it('AC-8: invalid name throws ValidationError with path "name", collapses multiple internal spaces, trims', () => {
      // Name collapse
      const industry = Industry.create({
        id: validId,
        code: '4923',
        name: '  Transporte   de carga ',
      });
      expect(industry.name).toBe('Transporte de carga');

      // Less than 2 characters
      expect(() =>
        Industry.create({ id: validId, code: '4923', name: ' T ' }),
      ).toThrow(ValidationError);

      try {
        Industry.create({ id: validId, code: '4923', name: ' T ' });
      } catch (err) {
        expect(err).toBeInstanceOf(ValidationError);
        const valErr = err as ValidationError;
        expect(valErr.details).toContainEqual(
          expect.objectContaining({ path: 'name' }),
        );
      }

      // More than 120 characters
      const longName = 'A'.repeat(121);
      try {
        Industry.create({ id: validId, code: '4923', name: longName });
      } catch (err) {
        expect(err).toBeInstanceOf(ValidationError);
        const valErr = err as ValidationError;
        expect(valErr.details).toContainEqual(
          expect.objectContaining({ path: 'name' }),
        );
      }
    });

    it('collects multiple validation issues when both code and name are invalid', () => {
      try {
        Industry.create({ id: validId, code: 'invalid code', name: ' ' });
      } catch (err) {
        expect(err).toBeInstanceOf(ValidationError);
        const valErr = err as ValidationError;
        expect(valErr.details).toContainEqual(
          expect.objectContaining({ path: 'code' }),
        );
        expect(valErr.details).toContainEqual(
          expect.objectContaining({ path: 'name' }),
        );
      }
    });
  });

  describe('restore', () => {
    it('restores an inactive industry with trimmed code and normalized name', () => {
      const industry = Industry.restore({
        id: validId,
        code: '  4923  ',
        name: '  Transporte   pesado  ',
        active: false,
      });

      expect(industry.id).toBe(validId);
      expect(industry.code).toBe('4923');
      expect(industry.name).toBe('Transporte pesado');
      expect(industry.active).toBe(false);
    });

    it('validates invariants on restore', () => {
      expect(() =>
        Industry.restore({
          id: validId,
          code: 'bad code',
          name: 'Valid Name',
          active: true,
        }),
      ).toThrow(ValidationError);
    });
  });

  describe('rename and setActive immutability', () => {
    it('AC-9: rename and setActive return a new instance and do not mutate original', () => {
      const original = Industry.create({
        id: validId,
        code: '4923',
        name: 'Transporte de carga',
      });

      const renamed = original.rename('  Transporte   logístico ');
      expect(renamed).not.toBe(original);
      expect(original.name).toBe('Transporte de carga');
      expect(renamed.name).toBe('Transporte logístico');
      expect(renamed.id).toBe(original.id);
      expect(renamed.code).toBe(original.code);
      expect(renamed.active).toBe(original.active);

      const toggled = original.setActive(false);
      expect(toggled).not.toBe(original);
      expect(original.active).toBe(true);
      expect(toggled.active).toBe(false);
      expect(toggled.id).toBe(original.id);
      expect(toggled.code).toBe(original.code);
      expect(toggled.name).toBe(original.name);
    });

    it('AC-9: rename validates name invariants just like create', () => {
      const original = Industry.create({
        id: validId,
        code: '4923',
        name: 'Transporte de carga',
      });

      expect(() => original.rename('   ')).toThrow(ValidationError);

      try {
        original.rename('X');
      } catch (err) {
        expect(err).toBeInstanceOf(ValidationError);
        const valErr = err as ValidationError;
        expect(valErr.details).toContainEqual(
          expect.objectContaining({ path: 'name' }),
        );
      }
    });
  });
});
