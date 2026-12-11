import { useEffect, useRef } from 'react';
import { ArrowRight, ChartNoAxesColumnIncreasing, Layers3, ListOrdered, Workflow, X } from 'lucide-react';
import type { Example } from '../examples';
import type { Message } from '../i18n/catalog';
import { useLanguage } from '../i18n/Language';

const visualizers = [
  { title: 'arrayVisualizer', description: 'libraryArray', example: 'bubble', icon: ChartNoAxesColumnIncreasing },
  { title: 'stack', description: 'libraryStack', example: 'stack', icon: Layers3 },
  { title: 'queue', description: 'libraryQueue', example: 'queue', icon: ListOrdered },
  { title: 'linked_list', description: 'libraryLinkedList', example: 'linked_list', icon: Workflow },
  { title: 'callStack', description: 'libraryCallStack', example: 'factorial', icon: Layers3 },
] satisfies { title: Message; description: Message; example: Example; icon: typeof Layers3 }[];

export function VisualizerLibrary({ onClose, onChoose }: { onClose: () => void; onChoose: (example: Example) => void }) {
  const { t } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  return <dialog ref={dialog} className="file-dialog visualizer-library" aria-labelledby="library-title"
    aria-describedby="library-intro" onCancel={(event) => { event.preventDefault(); onClose(); }}>
    <div className="library-heading">
      <h2 id="library-title">{t('visualizerLibrary')}</h2>
      <button type="button" className="icon-button" aria-label={t('close')} onClick={onClose}><X size={16} /></button>
    </div>
    <p id="library-intro">{t('libraryIntro')}</p>
    <ul className="library-cards">
      {visualizers.map(({ title, description, example, icon: Icon }) => <li key={example}>
        <button type="button" onClick={() => onChoose(example)} aria-labelledby={`visualizer-${example}`}
          aria-describedby={`description-${example}`}>
          <span className="library-icon"><Icon size={19} aria-hidden="true" /></span>
          <span className="library-card-copy">
            <strong id={`visualizer-${example}`}>{t(title)}</strong>
            <span id={`description-${example}`}>{t(description)}</span>
          </span>
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      </li>)}
    </ul>
  </dialog>;
}
