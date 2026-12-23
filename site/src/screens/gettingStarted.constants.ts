import type { I18nKey } from '../i18n/en';

export const RELEASES_DOC_URL = 'https://github.com/mixua/dev-digest-ai-marketplace/blob/main/docs/RELEASES.md';

export interface Step { label: I18nKey; command: string }

export const INSTALL_STEPS: Step[] = [
  { label: 'gs.step.add', command: 'claude plugin marketplace add mixua/dev-digest-ai-marketplace --scope project' },
  { label: 'gs.step.install', command: 'claude plugin install sdd-engineering@dev-digest-ai-marketplace --scope project' },
  { label: 'gs.step.reload', command: '/reload-plugins' },
];

export const UPDATE_STEPS: Step[] = [
  { label: 'gs.step.updateMarket', command: 'claude plugin marketplace update dev-digest-ai-marketplace' },
  { label: 'gs.step.updatePlugin', command: 'claude plugin update sdd-engineering@dev-digest-ai-marketplace --scope project' },
  { label: 'gs.step.reload', command: '/reload-plugins' },
];
