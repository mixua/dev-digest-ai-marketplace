import { useState, useEffect } from 'react';
import { t } from '../i18n/en';
import { loadBody } from '../lib/data';
import { Markdown } from './Markdown';
import { ExternalLink } from './ExternalLink';

type State = { path: string; text: string | null }; // text null = failed

export function MarkdownBody({ path, githubUrl, emptyText }: { path: string | null; githubUrl: string; emptyText: string }) {
  const [state, setState] = useState<State | null>(null);

  useEffect(() => {
    if (path === null) return;
    let live = true;
    loadBody(path).then(
      (text) => live && setState({ path, text }),
      () => live && setState({ path, text: null }),
    );
    return () => { live = false; };
  }, [path]);

  const current = state && state.path === path ? state : null;

  if (path === null) return <p className="empty">{emptyText}</p>;
  if (!current) return <p className="muted" role="status">{t('md.loading')}</p>;
  if (current.text === null) {
    return (
      <p className="muted">
        {t('md.unavailable')} · <ExternalLink href={githubUrl}>{t('md.viewOnGithub')}</ExternalLink>
      </p>
    );
  }
  return <Markdown source={current.text} dropLeadH1 />;
}
