import { useMemo } from 'react';
import { PageHeading } from '../components/PageHeading';
import { t } from '../i18n/en';
import type { Catalog } from '../lib/data';
import type { Hit } from '../lib/search';
import { ResultCard } from './ResultCard';
import './screens.css';

const GROUPS = ['plugin', 'skill', 'agent'] as const;

export function Search({ catalog, q }: { catalog: Catalog; q: string }) {
  const hits = useMemo(() => catalog.search.search(q), [catalog, q]);
  const installByPlugin = new Map(catalog.index.plugins.map((p) => [p.name, p.installCommand]));
  const card = (h: Hit) => {
    const id = 'plugin' in h ? h.plugin.id : h.artifact.id;
    const owner = 'plugin' in h ? h.plugin.name : h.artifact.plugin;
    return <ResultCard key={id} hit={h} installCommand={installByPlugin.get(owner) ?? ''} />;
  };
  const browsing = q.trim() === '';

  return (
    <main className="page">
      <PageHeading title={t('screen.search')} />
      {hits.length === 0 ? (
        <div className="empty-state" role="status">
          <p>{t('search.empty', { q })}</p>
          <p className="muted">{t('search.hint')}</p>
          <a href="#/search?q=">{t('search.browseAll')}</a>
        </div>
      ) : (
        <>
          <p className="muted" role="status">
            {browsing ? t('search.countAll', { count: hits.length }) : t('search.count', { count: hits.length, q })}
          </p>
          {browsing ? (
            GROUPS.map((kind) => {
              const group = hits.filter((h) => h.kind === kind);
              return group.length === 0 ? null : (
                <section key={kind}>
                  <h2>{t(`search.group.${kind}`)}</h2>
                  <ul className="results">{group.map(card)}</ul>
                </section>
              );
            })
          ) : (
            <ul className="results">{hits.map(card)}</ul>
          )}
        </>
      )}
    </main>
  );
}
