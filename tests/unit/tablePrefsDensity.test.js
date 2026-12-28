// The default row density from Settings → Appearance (docs/SCREEN_SPECS.md
// §15): tables use it until they have a density of their own (TC-SET-04 at
// unit level).
import { describe, it, expect, beforeEach } from 'vitest';
import {
  applyPrefsPatch, DEFAULT_DENSITY_STORAGE_KEY, readDefaultDensity, sanitisePrefs, writeDefaultDensity
} from '../../src/components/data-table/useTablePrefs.js';

beforeEach(() => {
  window.localStorage.clear();
});

describe('TC-SET-04 default row density', () => {
  it('TC-SET-04 reads and writes the default in this browser, comfortable when unset or corrupt', () => {
    expect(readDefaultDensity()).toBe('comfortable');
    writeDefaultDensity('compact');
    expect(window.localStorage.getItem(DEFAULT_DENSITY_STORAGE_KEY)).toBe('compact');
    expect(readDefaultDensity()).toBe('compact');
    writeDefaultDensity('enormous');
    expect(readDefaultDensity()).toBe('compact');
    window.localStorage.setItem(DEFAULT_DENSITY_STORAGE_KEY, 'enormous');
    expect(readDefaultDensity()).toBe('comfortable');
  });

  it('TC-SET-04 a table with no density of its own follows the default', () => {
    expect(sanitisePrefs(null, 'compact').density).toBe('compact');
    expect(sanitisePrefs({ pageSize: 50 }, 'compact')).toMatchObject({ density: 'compact', pageSize: 50 });
    expect(sanitisePrefs({ density: 'comfortable' }, 'compact').density).toBe('comfortable');
    expect(sanitisePrefs({ density: 'huge' }, 'compact').density).toBe('compact');
    expect(sanitisePrefs(null).density).toBe('comfortable');
  });

  it('TC-SET-04 saving another preference does not freeze the default into the table', () => {
    const afterWidth = applyPrefsPatch(null, { columnSizing: { name: 240 } }, 'compact');
    expect(afterWidth).not.toHaveProperty('density');
    expect(afterWidth.columnSizing).toEqual({ name: 240 });
    // Later the default changes; the table still follows it.
    expect(sanitisePrefs(afterWidth, 'comfortable').density).toBe('comfortable');

    const viaFunction = applyPrefsPatch(afterWidth, (current) => ({ columnVisibility: { ...current.columnVisibility, id: false } }), 'compact');
    expect(viaFunction).not.toHaveProperty('density');
  });

  it('TC-SET-04 a density picked on the table is kept over the default', () => {
    const picked = applyPrefsPatch(null, { density: 'compact' }, 'comfortable');
    expect(picked.density).toBe('compact');
    const later = applyPrefsPatch(picked, { pageSize: 100 }, 'comfortable');
    expect(later).toMatchObject({ density: 'compact', pageSize: 100 });
  });
});
