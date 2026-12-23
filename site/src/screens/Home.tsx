import { useState, type FormEvent } from 'react';
import { Markdown } from '../components/Markdown';
import { PageHeading } from '../components/PageHeading';
import { t } from '../i18n/en';
import type { Catalog } from '../lib/data';
import { formatHash, navigate } from '../lib/router';
import { DependencyGraph } from './DependencyGraph';
import './screens.css';

const FEED_COUNT = 5;

const firstLine = (md: string | null) =>
  md?.split('\n').map((l) => l.replace(/^[\s#>*-]+/, '').trim()).find(Boolean) ?? null;

export function Home({ catalog }: { catalog?: Catalog }) {
  const [q, setQ] = useState('');
  const tiles = catalog && [
    { key: 'home.stat.plugins', value: catalog.stats.plugins },
    { key: 'home.stat.skills', value: catalog.stats.skills },
    { key: 'home.stat.agents', value: catalog.stats.agents },
    { key: 'home.stat.releases', value: catalog.stats.releases },
  ] as const;

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    navigate({ name: 'search', q });
  }

  return (
    <main className="page">
      <section className="hero">
        <p className="eyebrow">{t('home.eyebrow')}</p>
        <PageHeading title={t('home.title')} />
        <p className="muted">{t('home.subtitle')}</p>
        <form className="hero-search" role="search" onSubmit={onSubmit}>
          <input
            type="search" value={q} onChange={(e) => setQ(e.target.value)}
            aria-label={t('home.searchLabel')} placeholder={t('home.searchPlaceholder')}
          />
          <button type="submit" className="btn">{t('home.searchButton')}</button>
        </form>
      </section>

      {catalog && tiles ? <HomeBody catalog={catalog} tiles={tiles} /> : <p className="muted" role="status">{t('site.loading')}</p>}
    </main>
  );
}

type Tile = { key: 'home.stat.plugins' | 'home.stat.skills' | 'home.stat.agents' | 'home.stat.releases'; value: number };

function HomeBody({ catalog, tiles }: { catalog: Catalog; tiles: readonly Tile[] }) {
  const { index, releases } = catalog;
  return (
    <>
      <ul className="tiles" aria-label={t('home.stats')}>
        {tiles.map((tile) => (
          <li key={tile.key} className="card-box tile">
            <span className="tile-num">{tile.value}</span>
            <span className="tile-label">{t(tile.key)}</span>
          </li>
        ))}
      </ul>

      <section>
        <h2>{t('home.latest')}</h2>
        <ul className="feed">
          {releases.releases.slice(0, FEED_COUNT).map((r) => (
            <li key={`${r.plugin}@${r.version}`} className="card-box feed-row">
              <span className="chip">{t('common.version', { version: r.version })}</span>
              <a href={formatHash({ name: 'plugin', id: r.plugin })}>{r.plugin}</a>
              <span className="feed-note">
                {(() => { const l = firstLine(r.notesMarkdown); return l ? <Markdown source={l} inline /> : t('release.noNotes'); })()}
              </span>
              <span className="muted">{r.date ?? t('common.dash')}</span>
              {r.tag === null && <span className="chip">{t('release.untagged')}</span>}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>{t('home.graph')}</h2>
        <DependencyGraph plugins={index.plugins} />
      </section>

      <nav className="home-links">
        <a href="#/whats-new">{t('home.allReleases')}</a>
        <a href="#/getting-started">{t('home.gettingStarted')}</a>
        <a href="#/search?q=">{t('home.browseAll')}</a>
      </nav>
    </>
  );
}
