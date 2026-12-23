import { useEffect, useRef, useState, type FormEvent } from 'react';
import { t } from '../i18n/en';
import { navigate, useRoute } from '../lib/router';
import { ExternalLink } from './ExternalLink';

const DEBOUNCE_MS = 150;

export function Header({ repoUrl }: { repoUrl?: string }) {
  const route = useRoute();
  const routeQ = route.name === 'search' ? route.q : '';
  const [value, setValue] = useState(routeQ);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => setValue(routeQ), [routeQ]);
  useEffect(() => () => clearTimeout(timer.current), []);

  function onChange(next: string) {
    setValue(next);
    clearTimeout(timer.current);
    if (route.name === 'search') {
      timer.current = setTimeout(() => navigate({ name: 'search', q: next }, { replace: true }), DEBOUNCE_MS);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    clearTimeout(timer.current);
    navigate({ name: 'search', q: value });
  }

  return (
    <header className="header">
      <a className="logo" href="#/" aria-label={t('header.logoLabel')}>
        <span className="logo-mark" aria-hidden="true">◆</span>
        <span>{t('site.name')}</span>
      </a>
      <form className="header-search" role="search" onSubmit={onSubmit}>
        <input
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label={t('header.searchLabel')}
          placeholder={t('header.searchPlaceholder')}
        />
      </form>
      <nav className="header-nav" aria-label={t('header.nav')}>
        <a href="#/getting-started">{t('header.gettingStarted')}</a>
        <a href="#/whats-new">{t('header.whatsNew')}</a>
        {repoUrl && <ExternalLink href={repoUrl}>{t('header.github')}</ExternalLink>}
      </nav>
    </header>
  );
}
