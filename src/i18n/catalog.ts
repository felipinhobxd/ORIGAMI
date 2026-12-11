import en from './messages/en.json';
import pt from './messages/pt-BR.json';
import es from './messages/es.json';
import fr from './messages/fr.json';
import de from './messages/de.json';
import hi from './messages/hi.json';
import ru from './messages/ru.json';
import zh from './messages/zh-CN.json';
import ja from './messages/ja.json';
import ar from './messages/ar.json';
import { isStructureEvent, type StructureEvent, type TraceEvent } from '../domain/events';
import { structureKind } from '../domain/structures';

export type Message = keyof typeof en;
export const catalogs = {
  en, 'pt-BR': pt, es, fr, de, hi, ru, 'zh-CN': zh, ja, ar,
} satisfies Record<string, Record<Message, string>>;
export type Locale = keyof typeof catalogs;
export const localeNames: Record<Locale, string> = {
  en: 'English', 'pt-BR': 'Português (Brasil)', es: 'Español', fr: 'Français',
  de: 'Deutsch', hi: 'हिन्दी', ru: 'Русский', 'zh-CN': '简体中文', ja: '日本語', ar: 'العربية',
};
export const defaultLocale = 'en' satisfies Locale;
export const languageKey = 'origami.language';
export const locales = Object.keys(catalogs) as Locale[];

export function parseLocale(value: string | null): Locale {
  return locales.find((locale) => locale === value) ?? defaultLocale;
}

export type Translate = (key: Message, variables?: Record<string, string | number>) => string;
export function translator(locale: Locale): Translate {
  return (key, variables) => catalogs[locale][key].replace(/\{(\w+)\}/g,
    (placeholder, name: string) => String(variables?.[name] ?? placeholder));
}

const eventLabels = {
  'execution.started': 'started',
  'execution.completed': 'completed',
  'execution.failed': 'failed',
  'execution.cancelled': 'cancelled',
  'execution.timed_out': 'timed_out',
  'execution.truncated': 'truncated',
  'execution.line': 'line',
  'execution.call': 'call',
  'execution.return': 'return',
  'execution.exception': 'exception',
  'algorithm.compare': 'compare',
  'algorithm.swap': 'swap',
  'output.stdout': 'stdout',
  'output.stderr': 'stderr',
} satisfies Record<Exclude<TraceEvent, StructureEvent>['type'], Message>;

export function eventLabel(event: TraceEvent, t: Translate) {
  if (isStructureEvent(event)) return t(structureKind(event.type)) + ' · ' + event.type.split('.')[1];
  return t(eventLabels[event.type]);
}

const editorKeys = [
  'Find', 'Replace', 'all', 'match case', 'regexp', 'by word', 'replace all', 'close',
  'Go to line', 'go', 'current match', 'on line', 'replaced $ matches', 'replaced match on line $',
  'folded code', 'unfold', 'to', 'Completions', 'Selection deleted', 'Control character',
  'Diagnostics', 'No diagnostics', 'Fold line', 'Unfold line', 'Folded lines', 'Unfolded lines',
] as const;

export function editorPhrases(t: Translate) {
  return {
    ...Object.fromEntries(editorKeys.map((key) => [key, t(key)])),
    next: t('nextMatch'), previous: t('previousMatch'), replace: t('Replace'),
  };
}
