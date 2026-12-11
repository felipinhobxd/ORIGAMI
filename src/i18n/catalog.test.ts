import { describe, expect, it } from 'vitest';
import { catalogs, defaultLocale, locales, parseLocale, translator, type Message } from './catalog';

describe('localization catalogs', () => {
  it('uses English for missing or unsupported language preferences', () => {
    expect(parseLocale(null)).toBe(defaultLocale);
    expect(parseLocale('unknown')).toBe(defaultLocale);
    expect(parseLocale('pt-BR')).toBe('pt-BR');
  });

  it('provides every message and interpolation variable in every language', () => {
    for (const locale of locales) {
      for (const key of Object.keys(catalogs.en) as Message[]) {
        const original = catalogs.en[key];
        const translation = translator(locale)(key);
        expect(translation.trim(), `${locale}: ${key}`).not.toBe('');
        expect(translation.match(/\{\w+\}/g)?.sort(), `${locale}: ${key}`).toEqual(original.match(/\{\w+\}/g)?.sort());
      }
    }
    expect(translator('pt-BR')('stepOf', { current: 2, total: 10 })).toBe('Passo 2 de 10');
  });
});
