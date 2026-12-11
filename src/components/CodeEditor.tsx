import { useEffect, useRef, type RefObject } from 'react';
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
  { tag: [tags.keyword, tags.controlKeyword], color: 'var(--syntax-keyword)', fontWeight: '600' },
  { tag: [tags.number, tags.bool], color: 'var(--syntax-number)' },
  { tag: tags.string, color: 'var(--syntax-string)' },
  { tag: tags.comment, color: 'var(--syntax-comment)', fontStyle: 'italic' },
  { tag: [tags.function(tags.variableName), tags.definition(tags.variableName)], color: 'var(--syntax-function)' },
  { tag: tags.operator, color: 'var(--syntax-operator)' },
]);

const editorTheme = EditorView.theme({
  '&': { height: '100%', fontSize: '14px', color: 'var(--editor-text)', background: 'var(--panel)', colorScheme: 'inherit' },
  '.cm-content, .cm-gutters': { fontFamily: 'var(--mono)', lineHeight: '1.85' },
  '.cm-content': { padding: '15px 12px 18px 2px' },
  '.cm-gutters': { border: 0, background: 'var(--panel)', color: 'var(--gutter-text)', paddingRight: '8px' },
  '.cm-lineNumbers .cm-gutterElement': { minWidth: '29px' },
  '.cm-activeLine, .cm-activeLineGutter': { background: 'var(--active-line)' },
  '.cm-cursor': { borderLeftColor: 'var(--editor-text)' },
  '.cm-selectionBackground, &.cm-focused .cm-selectionBackground': { background: 'var(--selection)' },
  '.cm-scroller:focus-visible': { outline: '2px solid var(--blue)', outlineOffset: '-2px' },
  '.cm-panels': { background: 'var(--panel-head)', color: 'var(--editor-text)' },
  '.cm-panels input': { background: 'var(--editor-bg)', color: 'var(--editor-text)', borderColor: 'var(--input-edge)' },
  '.cm-panels button': { background: 'var(--button-bg)', color: 'var(--editor-text)', borderColor: 'var(--button-edge)' },
  '.cm-tooltip': { background: 'var(--dialog-bg)', color: 'var(--editor-text)', borderColor: 'var(--input-edge)' },
  '.cm-tooltip-autocomplete > ul > li[aria-selected]': { background: 'var(--selected-bg)', color: 'var(--editor-text)' },
  '.cm-line.trace-line': { background: 'var(--trace-line)', boxShadow: 'inset 2px 0 var(--blue)' },
  '.trace-instruction': { background: 'var(--trace-instruction)', textDecoration: 'underline', textDecorationColor: 'var(--trace-underline)', textUnderlineOffset: '3px' },
  '&.cm-focused': { outline: '1px solid var(--blue)', outlineOffset: '-2px' },
}, { dark: true });

export type CodeEditorHandle = { readCode: () => string };

export function CodeEditor({
  code, source, locked, focusOnOpen = false, readOnly = false, revealSource = false, label, onChange, onRun, handle,
}: {
  code: string; source?: TraceSource; locked: boolean; focusOnOpen?: boolean;
  readOnly?: boolean; revealSource?: boolean; label?: string;
  onChange?: (code: string) => void; onRun?: () => void;
  handle?: RefObject<CodeEditorHandle | undefined>;
}) {
  const { t } = useLanguage();
  const target = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const lock = useRef(new Compartment());
  const language = useRef(new Compartment());
  const callbacks = useRef({ onChange, onRun });
  const initialCode = useRef(code);
  const initialFocus = useRef(focusOnOpen);
  const changeFrame = useRef<number | undefined>(undefined);
  const emitted = useRef(new Set<string>());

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
          if (!update.docChanged || update.transactions.some((tr) => tr.annotation(Transaction.userEvent) === 'origami.replace')) return;
          if (changeFrame.current !== undefined) cancelAnimationFrame(changeFrame.current);
          changeFrame.current = requestAnimationFrame(() => {
            changeFrame.current = undefined;
            const next = editor.state.doc.toString();
            emitted.current.add(next);
            callbacks.current.onChange?.(next);
          });
        }),
      ],
    });
    view.current = editor;
    const api = { readCode: () => editor.state.doc.toString() };
    if (handle) handle.current = api;
    if (initialFocus.current) editor.focus();
    return () => {
      if (changeFrame.current !== undefined) cancelAnimationFrame(changeFrame.current);
      if (handle?.current === api) handle.current = undefined;
      editor.destroy();
      view.current = null;
    };
  }, [handle]);

  useEffect(() => {
    view.current?.dispatch({ effects: language.current.reconfigure([
      EditorState.phrases.of(editorPhrases(t)),
      EditorView.contentAttributes.of({ 'aria-label': label ?? t('pythonCode'), spellcheck: 'false' }),
    ]) });
  }, [t, label]);

  useEffect(() => {
    const scroller = view.current?.scrollDOM;
    if (!scroller) return;
    if (locked || readOnly) {
      scroller.tabIndex = 0;
      scroller.setAttribute('role', 'group');
      scroller.setAttribute('aria-label', label ?? t('pythonCode'));
    } else {
      scroller.removeAttribute('tabindex');
      scroller.removeAttribute('role');
      scroller.removeAttribute('aria-label');
    }
  }, [locked, readOnly, label, t]);

  useEffect(() => {
    const editor = view.current;
    if (!editor) return;
    if (code === editor.state.doc.toString()) {
      emitted.current.delete(code);
      return;
    }
    // A parent update caused by an older editor notification must not revert a newer edit.
    if (emitted.current.delete(code)) return;
    if (changeFrame.current !== undefined) cancelAnimationFrame(changeFrame.current);
    changeFrame.current = undefined;
    emitted.current.clear();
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
