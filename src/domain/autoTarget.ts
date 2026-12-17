import type { MappingTarget } from './fields';
import type { Classification } from './classification/types';

/**
 * Silent auto-mapping used by quick fill and the context menu: only real
 * persona fields are filled — `unknown` and `neverFill` stay untouched.
 */
export function autoTarget(classification: Classification): MappingTarget | null {
  if (classification.field === 'neverFill' || classification.field === 'unknown') return null;
  return classification.field;
}
