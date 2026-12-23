import { t } from '../i18n/en';
import { PageHeading } from './PageHeading';

export function NotFound() {
  return (
    <main className="page">
      <PageHeading title={t('notFound.title')} />
      <p className="muted">{t('notFound.text')}</p>
      <p>
        <a href="#/">{t('notFound.home')}</a> · <a href="#/search?q=">{t('notFound.search')}</a>
      </p>
    </main>
  );
}
