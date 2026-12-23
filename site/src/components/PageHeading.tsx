import { useEffect, useRef } from 'react';
import { t } from '../i18n/en';
import { routeKey, useRoute } from '../lib/router';

export function PageHeading({ title }: { title: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const key = routeKey(useRoute());

  useEffect(() => {
    document.title = `${title} · ${t('site.name')}`;
  }, [title]);

  // Focus only when the view identity changes, never on query edits.
  useEffect(() => {
    ref.current?.focus();
  }, [key]);

  return <h1 ref={ref} tabIndex={-1}>{title}</h1>;
}
