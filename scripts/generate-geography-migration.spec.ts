import { parseDptCsv, toInsertSql } from './generate-geography-migration.js';

describe('generate-geography-migration', () => {
  const sampleCsv = `cod_estado,iso_estado,estado,cod_municipio,municipio,cod_parroquia,parroquia
01,VE-A,Distrito Capital,01,Libertador,01,Altagracia
01,VE-A,Distrito Capital,01,Libertador,02,Antímano
02,VE-B,Anzoátegui,01,Anaco,01,Anaco
02,VE-B,Anzoátegui,01,Anaco,02,San Joaquín
02,VE-B,Anzoátegui,02,Aragua,01,Aragua de Barcelona`;

  describe('parseDptCsv', () => {
    it('AC-1: parses valid CSV with compound ids and deduplicates states and municipalities', () => {
      const rows = parseDptCsv(sampleCsv);

      expect(rows.states).toEqual([
        { id: 1, isoCode: 'VE-A', name: 'Distrito Capital' },
        { id: 2, isoCode: 'VE-B', name: 'Anzoátegui' },
      ]);

      expect(rows.municipalities).toEqual([
        { id: 101, stateId: 1, name: 'Libertador' },
        { id: 201, stateId: 2, name: 'Anaco' },
        { id: 202, stateId: 2, name: 'Aragua' },
      ]);

      expect(rows.parishes).toEqual([
        { id: 10101, municipalityId: 101, name: 'Altagracia' },
        { id: 10102, municipalityId: 101, name: 'Antímano' },
        { id: 20101, municipalityId: 201, name: 'Anaco' },
        { id: 20102, municipalityId: 201, name: 'San Joaquín' },
        { id: 20201, municipalityId: 202, name: 'Aragua de Barcelona' },
      ]);
    });

    it('AC-1: throws error with line number when CSV line has missing columns', () => {
      const invalidCsv = `cod_estado,iso_estado,estado,cod_municipio,municipio,cod_parroquia,parroquia
01,VE-A,Distrito Capital,01,Libertador,01`;

      expect(() => parseDptCsv(invalidCsv)).toThrow(/line 2/i);
    });

    it('AC-1: throws error with line number when code is not numeric', () => {
      const invalidCsv = `cod_estado,iso_estado,estado,cod_municipio,municipio,cod_parroquia,parroquia
01,VE-A,Distrito Capital,XX,Libertador,01,Altagracia`;

      expect(() => parseDptCsv(invalidCsv)).toThrow(/line 2/i);
    });

    it('AC-1: throws error with line number when state iso_estado is missing', () => {
      const invalidCsv = `cod_estado,iso_estado,estado,cod_municipio,municipio,cod_parroquia,parroquia
01,,Distrito Capital,01,Libertador,01,Altagracia`;

      expect(() => parseDptCsv(invalidCsv)).toThrow(/line 2/i);
    });
  });

  describe('toInsertSql', () => {
    it('AC-1: escapes single quotes and generates multi-row INSERTs ordered by id', () => {
      const rows = {
        states: [{ id: 1, isoCode: 'VE-A', name: "L'État" }],
        municipalities: [{ id: 101, stateId: 1, name: "D'Aragua" }],
        parishes: [{ id: 10101, municipalityId: 101, name: "O'Leary" }],
      };

      const sql = toInsertSql(rows);

      expect(sql).toContain(
        'INSERT INTO `state` (`id`, `iso_code`, `name`) VALUES',
      );
      expect(sql).toContain("(1, 'VE-A', 'L''État')");
      expect(sql).toContain(
        'INSERT INTO `municipality` (`id`, `state_id`, `name`) VALUES',
      );
      expect(sql).toContain("(101, 1, 'D''Aragua')");
      expect(sql).toContain(
        'INSERT INTO `parish` (`id`, `municipality_id`, `name`) VALUES',
      );
      expect(sql).toContain("(10101, 101, 'O''Leary')");
    });

    it('AC-1: produces deterministic SQL across multiple runs', () => {
      const rows = parseDptCsv(sampleCsv);
      const sql1 = toInsertSql(rows);
      const sql2 = toInsertSql(rows);

      expect(sql1).toBe(sql2);
      expect(sql1).toMatch(/-- Generated from reference data/);
    });
  });
});
