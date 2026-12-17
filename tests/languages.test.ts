import { describe, expect, it } from 'vitest';

import { classifyField } from '../src/domain/classification/classifier';
import { countryAliases } from '../src/domain/countries';
import { formatDateOfBirth } from '../src/domain/dateFormat';
import { generatePersonaData, transliterate } from '../src/domain/generator';
import type { FieldInput } from '../src/domain/classification/types';

const c = (o: Partial<FieldInput>) => classifyField({ tag: 'input', ...o }).field;

describe('French labels', () => {
  it.each([
    ['Prénom', 'firstName'],
    ['Nom de famille', 'lastName'],
    ['Nom complet', 'fullName'],
    ['Adresse e-mail', 'email'],
    ['Téléphone', 'phone'],
    ['Code postal', 'postalCode'],
    ['Ville', 'city'],
    ['Pays', 'country'],
    ['Date de naissance', 'dateOfBirth'],
    ['Société', 'company'],
    ['Mot de passe', 'neverFill'],
    ['Numéro de carte bancaire', 'neverFill'],
  ])('%s -> %s', (label, field) => {
    expect(c({ label })).toBe(field);
  });
});

describe('Spanish labels', () => {
  it.each([
    ['Nombre', 'firstName'],
    ['Apellidos', 'lastName'],
    ['Nombre completo', 'fullName'],
    ['Correo electrónico', 'email'],
    ['Teléfono', 'phone'],
    ['Código postal', 'postalCode'],
    ['Ciudad', 'city'],
    ['Provincia', 'state'],
    ['Empresa', 'company'],
    ['Contraseña', 'neverFill'],
    ['Número de tarjeta', 'neverFill'],
  ])('%s -> %s', (label, field) => {
    expect(c({ label })).toBe(field);
  });
});

describe('accent handling', () => {
  it('folds diacritics for derived emails/usernames', () => {
    expect(transliterate('Élodie')).toBe('elodie');
    expect(transliterate('Muñoz')).toBe('munoz');
    expect(transliterate('Müller')).toBe('mueller');
  });

  it('fr/es presets produce ASCII-only emails and plausible data', () => {
    for (const id of ['fr', 'es'] as const) {
      for (let seed = 0; seed < 30; seed++) {
        const d = generatePersonaData(id, seed);
        expect(d.contact.email).toMatch(/^[a-z0-9.-]+@example\.test$/);
        expect(d.address.postalCode).toMatch(/^\d{5}$/);
      }
    }
    expect(generatePersonaData('fr', 1).contact.phone).toMatch(/^\+33 1 99 00 \d{2} \d{2}$/);
    expect(generatePersonaData('es', 1).contact.phone).toMatch(/^\+34 \d{2} \d{3} \d{3}$/);
  });

  it('matches French/Spanish country names, accent-insensitively', () => {
    expect(countryAliases('Spain')).toContain('España');
    expect(countryAliases('espana')).toContain('Spain');
    expect(countryAliases('Allemagne')).toContain('Germany');
  });

  it('formats dates dd/mm/yyyy for fr/es', () => {
    expect(formatDateOfBirth('1994-06-14', 'fr-FR')).toBe('14/06/1994');
    expect(formatDateOfBirth('1994-06-14', 'es-ES')).toBe('14/06/1994');
  });
});
