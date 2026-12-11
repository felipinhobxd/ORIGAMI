import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import App from './App';
import { LanguageProvider } from './i18n/Language';
import { ThemeProvider } from './theme/Theme';

createRoot(document.getElementById('root')!).render(<StrictMode><ThemeProvider><LanguageProvider><App /></LanguageProvider></ThemeProvider></StrictMode>);
