import { CopyCommand } from '../components/CopyCommand';
import { ExternalLink } from '../components/ExternalLink';
import { KindBadge } from '../components/KindBadge';
import { MarkdownBody } from '../components/MarkdownBody';
import { NotFound } from '../components/NotFound';
import { PageHeading } from '../components/PageHeading';
import { t } from '../i18n/en';
import type { Catalog } from '../lib/data';
import { formatHash } from '../lib/router';
import './screens.css';

const pluginHref = (id: string) => formatHash({ name: 'plugin', id });

export function PluginPage({ catalog, id }: { catalog: Catalog; id: string }) {
  const plugin = catalog.index.plugins.find((p) => p.id === id);
  if (!plugin) return <NotFound />;

  const byId = new Map(catalog.index.artifacts.map((a) => [a.id, a]));
  const items = plugin.artifactIds.flatMap((aid) => byId.get(aid) ?? []);
  const kinds = ['skill', 'agent'] as const;

  return (
    <main className="page">
      <div className="plugin-head">
        <KindBadge kind="plugin" />
        <PageHeading title={plugin.name} />
        <span className="chip">{t('common.version', { version: plugin.version })}</span>
        {plugin.compatibilityMin && <span className="chip">{t('plugin.compat', { min: plugin.compatibilityMin })}</span>}
      </div>
      <p>{plugin.description}</p>
      <p className="muted">
        {t('plugin.author')}: {plugin.author?.name ?? catalog.index.marketplace.owner?.name ?? t('common.dash')}
      </p>
      <div className="result-actions">
        <CopyCommand command={plugin.installCommand} label={t('copy.install')} />
        <ExternalLink href={plugin.githubUrl}>{t('common.viewOnGithub')}</ExternalLink>
      </div>

      <section>
        <h2>{t('plugin.dependencies')}</h2>
        {plugin.dependencies.length === 0 ? (
          <p className="empty">{t('common.none')}</p>
        ) : (
          <ul>
            {plugin.dependencies.map((d) => (
              <li key={d.name}>
                <a href={pluginHref(d.name)}>{d.name}</a> <code>{d.range}</code>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2>{t('plugin.requiredBy')}</h2>
        {plugin.requiredBy.length === 0 ? (
          <p className="empty">{t('common.none')}</p>
        ) : (
          <ul>
            {plugin.requiredBy.map((n) => (
              <li key={n}><a href={pluginHref(n)}>{n}</a></li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2>{t('plugin.composition')}</h2>
        {kinds.map((kind) => {
          const group = items.filter((a) => a.kind === kind);
          return (
            <div key={kind}>
              <h3>{t(kind === 'skill' ? 'plugin.skills' : 'plugin.agents', { count: group.length })}</h3>
              <ul className="composition">
                {group.map((a) => (
                  <li key={a.id}>
                    <a href={formatHash({ name: 'artifact', id: a.id })}>{a.name}</a> <code>{a.invocation}</code>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </section>

      <section>
        <h2>{t('plugin.compatibility')}</h2>
        <MarkdownBody path={plugin.compatibilityPath} githubUrl={plugin.githubUrl} emptyText={t('plugin.noCompat')} />
      </section>
      <section>
        <h2>{t('plugin.readme')}</h2>
        <MarkdownBody path={plugin.readmePath} githubUrl={plugin.githubUrl} emptyText={t('plugin.noReadme')} />
      </section>
      <section>
        <h2>{t('plugin.changelog')}</h2>
        <MarkdownBody path={plugin.changelogPath} githubUrl={plugin.githubUrl} emptyText={t('plugin.noChangelog')} />
      </section>
    </main>
  );
}
