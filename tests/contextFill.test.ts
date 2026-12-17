import { beforeEach, describe, expect, it } from 'vitest';

import { fillContextField } from '../src/content/contextFill';
import { generatePersona } from '../src/domain/generator';

const persona = generatePersona('de', { seed: 9 });
const options = { locale: 'de-DE', mode: 'emptyOnly' as const };

describe('context-menu single field fill', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <form>
        <input id="fn" name="first_name" type="text" />
        <input id="ln" name="last_name" type="text" value="Keep?" />
        <input id="pw" name="password" type="password" />
        <input id="cc" name="card_number" type="text" />
        <input id="mystery" name="zzqx" type="text" />
        <label id="lbl" for="fn">First</label>
      </form>`;
  });

  it('fills only the targeted field', () => {
    const results = fillContextField(document.getElementById('fn'), { persona, options });
    expect(results[0]?.status).toBe('filled');
    expect((document.getElementById('fn') as HTMLInputElement).value).toBe(
      persona.data.identity.firstName,
    );
    expect((document.getElementById('ln') as HTMLInputElement).value).toBe('Keep?');
  });

  it('overwrites even in empty-only mode (explicit single-field action)', () => {
    fillContextField(document.getElementById('ln'), { persona, options });
    expect((document.getElementById('ln') as HTMLInputElement).value).toBe(
      persona.data.identity.lastName,
    );
  });

  it('never fills passwords or payment fields', () => {
    for (const id of ['pw', 'cc']) {
      const results = fillContextField(document.getElementById(id), { persona, options });
      expect(results[0]?.status).toBe('skipped');
      expect((document.getElementById(id) as HTMLInputElement).value).toBe('');
    }
  });

  it('skips unrecognized fields and non-field targets', () => {
    expect(
      fillContextField(document.getElementById('mystery'), { persona, options })[0]?.status,
    ).toBe('skipped');
    expect(fillContextField(document.getElementById('lbl'), { persona, options })[0]?.status).toBe(
      'skipped',
    );
    expect(fillContextField(null, { persona, options })[0]?.status).toBe('skipped');
  });
});
