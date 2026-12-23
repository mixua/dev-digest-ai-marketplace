import { CopyCommand } from '../components/CopyCommand';
import { ExternalLink } from '../components/ExternalLink';
import { PageHeading } from '../components/PageHeading';
import { t } from '../i18n/en';
import { INSTALL_STEPS, RELEASES_DOC_URL, UPDATE_STEPS, type Step } from './gettingStarted.constants';
import './screens.css';

function Steps({ steps }: { steps: Step[] }) {
  return (
    <ol className="steps">
      {steps.map((s) => (
        <li key={s.label}>
          <span>{t(s.label)}</span>
          <CopyCommand command={s.command} />
        </li>
      ))}
    </ol>
  );
}

export function GettingStarted() {
  return (
    <main className="page">
      <PageHeading title={t('screen.gettingStarted')} />
      <p className="muted">{t('gs.intro')}</p>
      <section>
        <h2>{t('gs.install')}</h2>
        <Steps steps={INSTALL_STEPS} />
      </section>
      <section>
        <h2>{t('gs.update')}</h2>
        <Steps steps={UPDATE_STEPS} />
      </section>
      <p className="muted">
        {t('gs.channels')} <ExternalLink href={RELEASES_DOC_URL}>{t('gs.channelsLink')}</ExternalLink>
      </p>
    </main>
  );
}
