import { autoTarget } from '../domain/autoTarget';
import type { FillContextFieldPayload, FillResult } from '../domain/messages';
import { isFillable } from './detector';
import { fillFields } from './fill';
import { scanDocument } from './scanner';
import { buildSelector } from './selector';

const FILLABLE_ANCESTOR = 'input, textarea, select, [contenteditable], [role="combobox"]';

/** Finds the form control a right-click landed on (or the one it sits inside). */
export function findFillableTarget(target: Element | null): Element | null {
  if (!target) return null;
  if (isFillable(target)) return target;
  const ancestor = target.closest(FILLABLE_ANCESTOR);
  return ancestor && isFillable(ancestor) ? ancestor : null;
}

/**
 * Fills ONE field (the element the user right-clicked) with the active
 * persona. Detection and the safety rules are identical to a full-page
 * fill: passwords, payment and other sensitive fields never reach the scan,
 * so they can never be filled this way either. An explicit single-field
 * action always overwrites, regardless of the "empty only" setting.
 */
export function fillContextField(
  target: Element | null,
  request: Pick<FillContextFieldPayload, 'persona' | 'options'>,
  doc: Document = document,
): FillResult[] {
  const element = findFillableTarget(target);
  if (!element) {
    return [
      {
        selector: '',
        target: 'unknown',
        status: 'skipped',
        detail: 'right-clicked element is not a fillable field',
      },
    ];
  }

  const selector = buildSelector(element);
  const field = scanDocument(doc).fields.find((f) => f.selector === selector);
  if (!field) {
    return [
      {
        selector,
        target: 'unknown',
        status: 'skipped',
        detail: 'sensitive or unsupported field — never filled automatically',
      },
    ];
  }

  const mapped = autoTarget(field.classification);
  if (!mapped) {
    return [
      {
        selector,
        label: field.label,
        target: field.classification.field,
        status: 'skipped',
        detail: 'field not recognized — map it from the popup instead',
      },
    ];
  }

  return fillFields(
    {
      persona: request.persona,
      options: { ...request.options, mode: 'overwrite' },
      mappings: [
        { selector, label: field.label ?? field.ariaLabel ?? field.placeholder, target: mapped },
      ],
    },
    doc,
  );
}
