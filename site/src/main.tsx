import React, { useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Hero from './components/Hero';
import Features from './components/Features';
import Showcase from './components/Showcase';
import HowItWorks from './components/HowItWorks';
import FAQ from './components/FAQ';
import FinalCTA from './components/FinalCTA';
import LicensePage from './components/LicensePage';
import './index.css';

type Page = 'home' | 'license';

function getCurrentPage(): Page {
  return window.location.hash === '#license' ? 'license' : 'home';
}

function App() {
  const [page, setPage] = useState<Page>(getCurrentPage);

  useEffect(() => {
    const onHashChange = () => setPage(getCurrentPage());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const goLicense = useCallback(() => {
    if (window.location.hash !== '#license') window.location.hash = 'license';
    else setPage('license');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const goHome = useCallback(() => {
    if (window.location.hash) history.pushState(null, '', `${window.location.pathname}${window.location.search}`);
    setPage('home');
  }, []);

  return (
    <>
      <Navbar page={page} goHome={goHome} goLicense={goLicense} />
      {page === 'license' ? (
        <LicensePage goHome={goHome} />
      ) : (
        <main>
          <Hero goLicense={goLicense} />
          <Features />
          <Showcase />
          <HowItWorks />
          <FAQ />
          <FinalCTA goLicense={goLicense} />
        </main>
      )}
      <Footer goLicense={goLicense} />
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
