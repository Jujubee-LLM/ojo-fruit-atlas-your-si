import React from 'react';
import { useSessionStore } from '@/stores/sessionStore';
import LandingPage from '@/pages/landing/source';
import SelectFruitsPage from '@/pages/select_fruits/source';
import Discover from '@/pages/discover/source';
import ComparePage from '@/pages/compare/source';
import RevealPage from '@/pages/reveal/source';
import CardPage from '@/pages/card/source';

export default function App() {
  const step = useSessionStore((s) => s.savedStep);

  switch (step) {
    case 'select_fruits':
      return <SelectFruitsPage />;
    case 'discover':
      return <Discover />;
    case 'compare':
      return <ComparePage />;
    case 'reveal':
      return <RevealPage />;
    case 'card':
      return <CardPage />;
    case 'landing':
    default:
      return <LandingPage />;
  }
}
