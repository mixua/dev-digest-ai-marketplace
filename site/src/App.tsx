import { useCallback, useEffect, useState } from 'react';
import { ErrorView } from './components/ErrorView';
import { Header } from './components/Header';
import { LiveRegion } from './components/LiveRegion';
import { NotFound } from './components/NotFound';
import { t } from './i18n/en';
import { loadCatalog, type Catalog } from './lib/data';
import { useRoute, type Route } from './lib/router';
import { ArtifactPage } from './screens/ArtifactPage';
import { GettingStarted } from './screens/GettingStarted';
import { Home } from './screens/Home';
import { PluginPage } from './screens/PluginPage';
import { Search } from './screens/Search';
import { WhatsNew } from './screens/WhatsNew';

type Load = { status: 'loading' } | { status: 'error' } | { status: 'ready'; catalog: Catalog };

function useCatalog() {
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    loadCatalog().then(
      (catalog) => live && setLoad({ status: 'ready', catalog }),
      () => live && setLoad({ status: 'error' }),
    );
    return () => { live = false; };
  }, [attempt]);

  const retry = useCallback(() => {
    setLoad({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);
  return { load, retry };
}

function Screen({ route, catalog }: { route: Route; catalog?: Catalog }) {
  // Same component per route while loading and ready, so heading focus/title fire once.
  switch (route.name) {
    case 'home': return <Home catalog={catalog} />;
    case 'getting-started': return <GettingStarted />;
    case 'not-found': return <NotFound />;
  }
  if (!catalog) return <main className="page"><p className="muted" role="status">{t('site.loading')}</p></main>;
  switch (route.name) {
    case 'search': return <Search catalog={catalog} q={route.q} />;
    case 'plugin': return <PluginPage catalog={catalog} id={route.id} />;
    case 'artifact': return <ArtifactPage catalog={catalog} id={route.id} />;
    case 'whats-new': return <WhatsNew catalog={catalog} />;
  }
}

export function App() {
  const { load, retry } = useCatalog();
  const route = useRoute();
  const catalog = load.status === 'ready' ? load.catalog : undefined;

  return (
    <>
      <Header repoUrl={catalog?.index.marketplace.repoUrl} />
      {load.status === 'error' ? <ErrorView onRetry={retry} /> : <Screen route={route} catalog={catalog} />}
      <LiveRegion />
    </>
  );
}
