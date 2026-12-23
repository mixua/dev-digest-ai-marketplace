import { t } from '../i18n/en';
import { PageHeading } from './PageHeading';

export function ErrorView({ onRetry }: { onRetry: () => void }) {
  return (
    <main className="page">
      <PageHeading title={t('error.title')} />
      <p className="muted">{t('error.text')}</p>
      <button type="button" className="btn" onClick={onRetry}>{t('error.retry')}</button>
    </main>
  );
}
