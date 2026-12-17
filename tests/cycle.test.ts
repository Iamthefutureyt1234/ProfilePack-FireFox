import { describe, expect, it } from 'vitest';

import { generatePersona } from '../src/domain/generator';
import { pickNextPersona } from '../src/services/personaService';

function make(createdAt: number) {
  return { ...generatePersona('de', { seed: createdAt }), createdAt };
}

describe('pickNextPersona', () => {
  const [a, b, c] = [make(1), make(2), make(3)] as const;

  it('returns null without personas', () => {
    expect(pickNextPersona([], null)).toBeNull();
  });
  it('starts at the oldest when none is active', () => {
    expect(pickNextPersona([c, a, b], null)?.id).toBe(a.id);
  });
  it('advances in creation order and wraps around', () => {
    expect(pickNextPersona([c, a, b], a.id)?.id).toBe(b.id);
    expect(pickNextPersona([c, a, b], b.id)?.id).toBe(c.id);
    expect(pickNextPersona([c, a, b], c.id)?.id).toBe(a.id);
  });
  it('stays on the only persona', () => {
    expect(pickNextPersona([a], a.id)?.id).toBe(a.id);
  });
});
