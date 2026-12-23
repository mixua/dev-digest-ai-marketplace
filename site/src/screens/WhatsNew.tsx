import { ExternalLink } from '../components/ExternalLink';
import { PageHeading } from '../components/PageHeading';
import { t } from '../i18n/en';
import type { Catalog } from '../lib/data';
import { formatHash } from '../lib/router';
import { Markdown } from '../components/Markdown';
import './screens.css';

export function WhatsNew({ catalog }: { catalog: Catalog }) {
  return (
    <main className="page">
      <PageHeading title={t('screen.whatsNew')} />
      <p className="muted">{t('whatsNew.intro')}</p>
      <ul className="feed">
        {catalog.releases.releases.map((r) => (
          <li key={`${r.plugin}@${r.version}`} className="card-box">
            <div className="feed-head">
              <span className="chip">{t('common.version', { version: r.version })}</span>
              <a href={formatHash({ name: 'plugin', id: r.plugin })}>{r.plugin}</a>
              <span className="muted">{r.date ?? t('common.dash')}</span>
              {r.tag && r.tagUrl ? (
                <ExternalLink href={r.tagUrl}>{t('release.tag', { tag: r.tag })}</ExternalLink>
              ) : (
                <span className="chip">{t('release.untagged')}</span>
              )}
            </div>
            {r.notesMarkdown ? (
              <Markdown source={r.notesMarkdown} />
            ) : (
              <p className="empty">{t('release.noNotes')}</p>
            )}
          </li>
        ))}
      </ul>
    </main>
  );
}
