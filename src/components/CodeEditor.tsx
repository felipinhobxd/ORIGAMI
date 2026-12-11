import { useEffect, useRef } from 'react';
import { basicSetup } from 'codemirror';
import { python } from '@codemirror/lang-python';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { Compartment, EditorState, Prec, StateEffect, StateField, Transaction } from '@codemirror/state';
import { Decoration, EditorView, keymap, type DecorationSet } from '@codemirror/view';
import { tags } from '@lezer/highlight';
import { editorPhrases } from '../i18n/catalog';
import { useLanguage } from '../i18n/Language';
import type { TraceSource } from '../domain/events';

const setSource = StateEffect.define<TraceSource | undefined>();
const encoder = new TextEncoder();

function offsetAtByte(text: string, byteColumn: number) {
  let units = 0;
  let bytes = 0;
  for (const character of text) {
    if (bytes === byteColumn) return units;
    bytes += encoder.encode(character).length;
    if (bytes > byteColumn) return;
    units += character.length;
  }
  return bytes === byteColumn ? units : undefined;
}

const currentLine = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(decorations, transaction) {
    for (const effect of transaction.effects) {
      if (!effect.is(setSource)) continue;
      const source = effect.value;
      const doc = transaction.state.doc;
      if (!source || source.line > doc.lines) return Decoration.none;
      const line = doc.line(source.line);
      const marks = [Decoration.line({ class: 'trace-line' }).range(line.from)];
      if (source.range && source.range.endLine <= doc.lines) {
        const endLine = doc.line(source.range.endLine);
        const from = offsetAtByte(line.text, source.range.column);
        const to = offsetAtByte(endLine.text, source.range.endColumn);
        if (from !== undefined && to !== undefined && line.from + from < endLine.from + to) {
          marks.push(Decoration.mark({ class: 'trace-instruction' }).range(line.from + from, endLine.from + to));
        }
      }
      return Decoration.set(marks, true);
    }
    return decorations.map(transaction.changes);
  },
  provide: (field) => EditorView.decorations.from(field),
});

const colors = HighlightStyle.define([
  { tag: [tags.keyword, tags.controlKeyword], color: '#8eb6ff', fontWeight: '600' },
  { tag: [tags.number, tags.bool], color: '#e8ba87' },
  { tag: tags.string, color: '#a6d7f3' },
  { tag: tags.comment, color: '#8497b7', fontStyle: 'italic' },
  { tag: [tags.function(tags.variableName), tags.definition(tags.variableName)], color: '#bed7ff' },
  { tag: tags.operator, color: '#90a9cc' },
]);

const editorTheme = EditorView.theme({
  '&': { height: '100%', fontSize: '14px', color: '#d9e6fa', background: '#0a1223' },
  '.cm-content, .cm-gutters': { fontFamily: 'var(--mono)', lineHeight: '1.85' },
  '.cm-content': { padding: '15px 12px 18px 2px' },
  '.cm-gutters': { border: 0, background: '#0a1223', color: '#8092ae', paddingRight: '8px' },
  '.cm-lineNumbers .cm-gutterElement': { minWidth: '29px' },
  '.cm-activeLine, .cm-activeLineGutter': { background: '#111e33' },
  '.cm-line.trace-line': { background: '#142d53', boxShadow: 'inset 2px 0 #60a5fa' },
  '.trace-instruction': { background: '#244477', textDecoration: 'underline', textDecorationColor: '#8ebcff', textUnderlineOffset: '3px' },
  '&.cm-focused': { outline: '1px solid #60a5fa', outlineOffset: '-2px' },
}, { dark: true });

export function CodeEditor({
  code, source, locked, focusOnOpen = false, readOnly = false, revealSource = false, label, onChange, onRun,
}: {
  code: string; source?: TraceSource; locked: boolean; focusOnOpen?: boolean;
  readOnly?: boolean; revealSource?: boolean; label?: string;
  onChange?: (code: string) => void; onRun?: () => void;
}) {
  const { t } = useLanguage();
  const target = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const lock = useRef(new Compartment());
  const language = useRef(new Compartment());
  const callbacks = useRef({ onChange, onRun });
  const initialCode = useRef(code);
  const initialFocus = useRef(focusOnOpen);

  useEffect(() => { callbacks.current = { onChange, onRun }; }, [onChange, onRun]);
  useEffect(() => {
    const editor = new EditorView({
      doc: initialCode.current, parent: target.current!,
      selection: { anchor: initialFocus.current ? initialCode.current.length : 0 },
      extensions: [
        basicSetup, python(), syntaxHighlighting(colors), editorTheme, currentLine, EditorView.lineWrapping,
        lock.current.of(EditorView.editable.of(true)),
        language.current.of([]),
        Prec.high(keymap.of([{ key: 'Mod-Enter', run: () => { callbacks.current.onRun?.(); return true; } }])),
        EditorView.updateListener.of((update) => {
          if (update.docChanged && !update.transactions.some((tr) => tr.annotation(Transaction.userEvent) === 'origami.replace')) {
            callbacks.current.onChange?.(update.state.doc.toString());
          }
        }),
      ],
    });
    view.current = editor;
    if (initialFocus.current) editor.focus();
    return () => { editor.destroy(); view.current = null; };
  }, []);

  useEffect(() => {
    view.current?.dispatch({ effects: language.current.reconfigure([
      EditorState.phrases.of(editorPhrases(t)),
      EditorView.contentAttributes.of({ 'aria-label': label ?? t('pythonCode'), spellcheck: 'false' }),
    ]) });
  }, [t, label]);

  useEffect(() => {
    const editor = view.current;
    if (!editor || code === editor.state.doc.toString()) return;
    editor.dispatch({
      changes: { from: 0, to: editor.state.doc.length, insert: code },
      annotations: Transaction.userEvent.of('origami.replace'),
    });
  }, [code]);

  useEffect(() => {
    view.current?.dispatch({ effects: lock.current.reconfigure([
      EditorView.editable.of(!locked),
      EditorState.readOnly.of(readOnly || locked),
    ]) });
  }, [locked, readOnly]);

  useEffect(() => {
    const editor = view.current;
    if (!editor) return;
    editor.dispatch({ effects: setSource.of(source) });
    if (!revealSource || !source || source.line > editor.state.doc.lines) return;
    editor.requestMeasure({
      read: (view) => {
        const block = view.lineBlockAt(view.state.doc.line(source.line).from);
        const { scrollTop, clientHeight } = view.scrollDOM;
        if (block.top < scrollTop || block.bottom > scrollTop + clientHeight) {
          return Math.max(0, block.top - clientHeight / 3);
        }
      },
      write: (offset, view) => { if (offset !== undefined) view.scrollDOM.scrollTop = offset; },
    });
  }, [source, revealSource]);

  return <div ref={target} className="code-mount" dir="ltr" />;
}
