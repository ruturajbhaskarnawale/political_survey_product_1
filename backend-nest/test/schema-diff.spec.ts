import 'reflect-metadata';
import * as fs from 'fs';
import * as path from 'path';
import { ALL_ENTITIES } from '../src/database/entities';
import { getMetadataArgsStorage } from 'typeorm';

describe('Schema Parity: Zero-Diff Verification', () => {
  const metadataPath = path.resolve(__dirname, '../../migration/db/schema_metadata.json');
  const baselineMetadata = JSON.parse(fs.readFileSync(metadataPath, 'utf-8'));

  it('must contain all 15 relational tables defined in Alembic baseline', () => {
    expect(ALL_ENTITIES.length).toBe(15);
    const storage = getMetadataArgsStorage();
    const entityTableNames = storage.tables
      .map((t) => (typeof t.name === 'function' ? (t.name as any)() : (t.name as string)));

    const baselineTables = Object.keys(baselineMetadata);

    expect(baselineTables.length).toBe(15);
    for (const table of baselineTables) {
      expect(entityTableNames).toContain(table);
    }
  });

  it('must define matching column names for every table', () => {
    const storage = getMetadataArgsStorage();

    for (const [tableName, tableSpec] of Object.entries<any>(baselineMetadata)) {
      const tableColumns = storage.columns.filter((c) => {
        const entityTable = storage.tables.find((t) => t.target === c.target);
        return entityTable && (typeof entityTable.name === 'function' ? (entityTable.name as any)() : (entityTable.name as string)) === tableName;
      });

      const columnNames = tableColumns.map((c) => c.propertyName);
      for (const expectedCol of tableSpec.columns) {
        expect(columnNames).toContain(expectedCol.name);
      }
    }
  });
});
