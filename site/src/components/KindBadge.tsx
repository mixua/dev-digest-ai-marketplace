import { t } from '../i18n/en';

export type BadgeKind = 'plugin' | 'skill' | 'agent';

export function KindBadge({ kind }: { kind: BadgeKind }) {
  return (
    <span className="badge" data-kind={kind}>
      <span className="dot" aria-hidden="true" />
      {t(`kind.${kind}`)}
    </span>
  );
}
