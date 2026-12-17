import React, { useEffect, useState } from 'react';
import IntroVideoSplash from './IntroVideoSplash';
import { siteConfig } from '../config/siteConfig';

const INTRO_SESSION_KEY = 'notareez_intro_played';

interface IntroVideoOverlayProps {
  isOwnerRoute: boolean;
  isHomeTab: boolean;
}

export function IntroVideoOverlay({ isOwnerRoute, isHomeTab }: IntroVideoOverlayProps) {
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (!siteConfig.brand.enableIntroVideo) return false;
    if (isOwnerRoute || !isHomeTab) return false;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
    try {
      return window.sessionStorage.getItem(INTRO_SESSION_KEY) !== '1';
    } catch {
      return false;
    }
  });

  // Mark this browser tab immediately on mount so refreshes or section switches never replay the intro
  useEffect(() => {
    try {
      window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // Ignore storage errors in restricted browsing contexts
    }
  }, []);

  // Dismiss immediately if user navigates to /#owner or leaves Home
  useEffect(() => {
    if (isOwnerRoute || !isHomeTab) {
      setShowIntro(false);
    }
  }, [isOwnerRoute, isHomeTab]);

  if (!showIntro) return null;

  return <IntroVideoSplash onComplete={() => setShowIntro(false)} />;
}

export default IntroVideoOverlay;
