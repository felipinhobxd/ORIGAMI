import { createRoot } from 'react-dom/client';
import { useEffect } from 'react';
import { LanguagePicker, LanguageProvider, useLanguage } from './i18n/Language';
import { ThemeProvider, ThemeToggle } from './theme/Theme';
import './styles.css';

function RuntimeHelp() {
  const { t } = useLanguage();
  useEffect(() => { document.title = `ORIGAMI — ${t('about')}`; }, [t]);
  return <main className="runtime-help">
    <div className="help-nav">
      <a href={import.meta.env.BASE_URL}>{t('back')}</a>
      <div className="help-controls"><ThemeToggle /><LanguagePicker /></div>
    </div>
    <h1>{t('about')}</h1>
    <p>{t('aboutLocal')}</p>
    <p>{t('aboutTrust')}</p>
    <p>{t('aboutLimits')}</p>
  </main>;
}

createRoot(document.getElementById('root')!).render(<ThemeProvider><LanguageProvider><RuntimeHelp /></LanguageProvider></ThemeProvider>);
