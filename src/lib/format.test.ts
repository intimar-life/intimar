import { describe, expect, it } from 'vitest';
import { spotsLabel } from './format';

describe('spotsLabel', () => {
  it('shows nothing when unset', () => {
    expect(spotsLabel(undefined)).toBeUndefined();
  });
  it('pluralises', () => {
    expect(spotsLabel(1)).toBe('Queda 1 cupo');
    expect(spotsLabel(5)).toBe('Quedan 5 cupos');
  });
  it('reports sold out at 0', () => {
    expect(spotsLabel(0)).toBe('Cupos agotados');
  });
});
