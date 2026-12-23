import { useMemo } from 'react';
import { renderMarkdown } from '../lib/markdown';

// The single sanitized-HTML sink: all rendered Markdown goes through here.
export function Markdown({ source, dropLeadH1, inline }: { source: string; dropLeadH1?: boolean; inline?: boolean }) {
  const html = useMemo(() => renderMarkdown(source, { dropLeadH1, inline }), [source, dropLeadH1, inline]);
  const Tag = inline ? 'span' : 'div';
  return <Tag className="md" dangerouslySetInnerHTML={{ __html: html }} />;
}
