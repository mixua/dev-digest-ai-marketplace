import { CopyCommand } from '../components/CopyCommand';
import { KindBadge, type BadgeKind } from '../components/KindBadge';
import { t } from '../i18n/en';
import type { Hit } from '../lib/search';
import { formatHash } from '../lib/router';

export function ResultCard({ hit, installCommand }: { hit: Hit; installCommand: string }) {
  const isPlugin = 'plugin' in hit;
  const a = isPlugin ? null : hit.artifact;
  const p = isPlugin ? hit.plugin : null;
  const name = p?.name ?? a!.name;
  const version = p?.version ?? a!.pluginVersion;
  const description = p?.description ?? a?.description ?? '';
  const href = p
    ? formatHash({ name: 'plugin', id: p.id })
    : formatHash({ name: 'artifact', id: a!.id });

  return (
    <li className="card-box result">
      <div className="result-head">
        <KindBadge kind={(p ? 'plugin' : a!.kind) as BadgeKind} />
        <a className="result-name" href={href}>{name}</a>
        <span className="chip">{t('common.version', { version })}</span>
        {a && <a href={formatHash({ name: 'plugin', id: a.plugin })}>{a.plugin}</a>}
      </div>
      <p className="clamp">{description}</p>
      <div className="result-actions">
        <CopyCommand command={installCommand} label={t('copy.install')} />
        <a className="btn btn-ghost" href={href}>{t('common.open')}</a>
      </div>
    </li>
  );
}
