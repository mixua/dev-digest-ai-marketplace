import { CopyCommand } from '../components/CopyCommand';
import { ExternalLink } from '../components/ExternalLink';
import { KindBadge, type BadgeKind } from '../components/KindBadge';
import { MarkdownBody } from '../components/MarkdownBody';
import { NotFound } from '../components/NotFound';
import { PageHeading } from '../components/PageHeading';
import { t } from '../i18n/en';
import type { Catalog } from '../lib/data';
import { formatHash } from '../lib/router';
import './screens.css';

export function ArtifactPage({ catalog, id }: { catalog: Catalog; id: string }) {
  const a = catalog.index.artifacts.find((x) => x.id === id);
  const plugin = a && catalog.index.plugins.find((p) => p.name === a.plugin);
  if (!a || !plugin) return <NotFound />;

  return (
    <main className="page">
      <nav className="crumbs" aria-label={t('artifact.breadcrumb')}>
        <a href="#/search?q=">{t('artifact.catalog')}</a> / <a href={formatHash({ name: 'plugin', id: plugin.id })}>{a.plugin}</a> / <span>{a.name}</span>
      </nav>
      <div className="plugin-head">
        <KindBadge kind={a.kind as BadgeKind} />
        <PageHeading title={a.name} />
        <span className="chip">{t('common.version', { version: a.pluginVersion })}</span>
      </div>
      <p>{a.description}</p>
      {a.manualOnly && <p className="note">{t('artifact.manualOnly')}</p>}

      <dl className="meta">
        <dt>{t('artifact.invocation')}</dt>
        <dd><CopyCommand command={a.invocation} /></dd>
        {a.kind === 'agent' && (
          <>
            <dt>{t('artifact.model')}</dt>
            <dd>{a.model ?? t('common.dash')}</dd>
            <dt>{t('artifact.tools')}</dt>
            <dd>{a.tools && a.tools.length > 0 ? a.tools.join(', ') : t('common.dash')}</dd>
          </>
        )}
      </dl>

      <section>
        <MarkdownBody path={a.bodyPath} githubUrl={a.githubUrl} emptyText={t('artifact.noBody')} />
        <p><ExternalLink href={a.githubUrl}>{t('common.viewOnGithub')}</ExternalLink></p>
      </section>

      <section className="card-box">
        <h2>{t('artifact.install', { plugin: a.plugin })}</h2>
        <CopyCommand command={plugin.installCommand} label={t('copy.install')} />
      </section>
    </main>
  );
}
