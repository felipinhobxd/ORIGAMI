import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Globe2 } from 'lucide-react';
import { defaultLocale, languageKey, localeNames, locales, parseLocale, translator, type Locale, type Translate } from './catalog';

const LanguageContext = createContext<{
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: Translate;
  number: Intl.NumberFormat;
}>({ locale: defaultLocale, setLocale: () => {}, t: translator(defaultLocale), number: new Intl.NumberFormat(defaultLocale) });

function readLocale(): Locale {
  try {
    return parseLocale(localStorage.getItem(languageKey));
  } catch {
    return defaultLocale;
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState(readLocale);
  const value = useMemo(() => ({
    locale, setLocale, t: translator(locale), number: new Intl.NumberFormat(locale),
  }), [locale]);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
    try {
      localStorage.setItem(languageKey, locale);
    } catch {
      // Keep the active language when browser storage is unavailable.
    }
  }, [locale]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export const useLanguage = () => useContext(LanguageContext);

export function LanguagePicker() {
  const { locale, setLocale, t } = useLanguage();
  return <label className="language-picker" title={t('language')}>
    <Globe2 size={16} aria-hidden="true" />
    <select aria-label={t('language')} value={locale} onChange={(event) => setLocale(parseLocale(event.target.value))}>
      {locales.map((id) => <option key={id} value={id} lang={id}>{localeNames[id]}</option>)}
    </select>
  </label>;
}
