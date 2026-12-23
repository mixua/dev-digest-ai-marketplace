import { useEffect, useRef, useState } from 'react';
import { t } from '../i18n/en';
import { copyText } from '../lib/clipboard';
import { announce } from './LiveRegion';

const COPIED_MS = 2000;

export function CopyCommand({ command, label }: { command: string; label?: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'fallback'>('idle');
  const codeRef = useRef<HTMLElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const buttonText = label ?? t('copy.button');

  useEffect(() => () => clearTimeout(timer.current), []);

  async function onCopy() {
    clearTimeout(timer.current);
    const result = await copyText(command);
    setState(result);
    if (result === 'copied') {
      announce(t('copy.announce', { text: command }));
      timer.current = setTimeout(() => setState('idle'), COPIED_MS);
    } else {
      const node = codeRef.current;
      if (node) {
        const range = document.createRange();
        range.selectNodeContents(node);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
      }
      announce(t('copy.fallback'));
    }
  }

  return (
    <div className="copy">
      <code ref={codeRef}>{command}</code>
      <button type="button" className="btn" onClick={onCopy} aria-label={state === 'copied' ? t('copy.copied') : t('copy.buttonLabel', { label: buttonText, text: command })}>
        {state === 'copied' ? t('copy.copied') : buttonText}
      </button>
      {state === 'fallback' && <span className="copy-hint">{t('copy.fallback')}</span>}
    </div>
  );
}
