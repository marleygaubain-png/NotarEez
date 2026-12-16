import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Volume2, VolumeX, ArrowRight } from 'lucide-react';

interface IntroVideoSplashProps {
  onComplete: () => void;
}

const INTRO_VIDEO_SRC = '/assets/aistudio/gemini_generated_video_434f7ed6_946eb1f4.mp4';
const FADE_DURATION_MS = 650;

export default function IntroVideoSplash({ onComplete }: IntroVideoSplashProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const exitingRef = useRef<boolean>(false);
  const exitTimerRef = useRef<number | null>(null);
  const hasStartedRef = useRef<boolean>(false);

  const [isExiting, setIsExiting] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(true);
  const [progress, setProgress] = useState<number>(0);

  const beginExit = useCallback(() => {
    if (exitingRef.current) return;
    exitingRef.current = true;
    setIsExiting(true);

    // Release scroll lock as soon as the fade begins so Home feels responsive immediately
    document.body.style.overflow = '';

    exitTimerRef.current = window.setTimeout(() => {
      onComplete();
    }, FADE_DURATION_MS);
  }, [onComplete]);

  // Lock page scroll while splash is active and clean up timers on unmount
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, []);

  // Keyboard Escape shortcut to skip intro
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        beginExit();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [beginExit]);

  // Initiate muted autoplay reliably with stall/failure safety guards
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = true;
    video.defaultMuted = true;

    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // If browser strictly blocks even muted autoplay, exit smoothly instead of trapping the visitor
        beginExit();
      });
    }

    // Safety fallback if video never starts playing (e.g. slow/offline load error)
    const startGuard = window.setTimeout(() => {
      if (!hasStartedRef.current) {
        beginExit();
      }
    }, 4500);

    // Hard upper-bound fallback (video is ~7s)
    const maxDurationGuard = window.setTimeout(() => {
      beginExit();
    }, 14000);

    return () => {
      window.clearTimeout(startGuard);
      window.clearTimeout(maxDurationGuard);
    };
  }, [beginExit]);

  const handlePlaying = () => {
    hasStartedRef.current = true;
  };

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video || !video.duration || !Number.isFinite(video.duration)) return;
    const ratio = Math.min(1, Math.max(0, video.currentTime / video.duration));
    setProgress(ratio);
  };

  const handleToggleMute = () => {
    const video = videoRef.current;
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);

    if (video) {
      video.muted = nextMuted;
      if (!nextMuted) {
        video.volume = 1;
        if (video.paused) {
          video.play().catch(() => {});
        }
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="NotarEez Signing Services welcome introduction"
      className={`fixed inset-0 z-[100] bg-[#06070A] flex items-center justify-center overflow-hidden transition-opacity duration-[650ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
        isExiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Full-Screen Gilded Welcome Video (adaptive fit prevents clipping on portrait mobile) */}
      <video
        ref={videoRef}
        src={INTRO_VIDEO_SRC}
        autoPlay
        muted
        playsInline
        preload="auto"
        onPlaying={handlePlaying}
        onTimeUpdate={handleTimeUpdate}
        onEnded={beginExit}
        onError={beginExit}
        className="w-full h-full object-contain sm:object-cover select-none"
      />

      {/* Measured Bottom Scrim for Guaranteed Control Legibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#06070A]/85 via-[#06070A]/35 to-transparent"
      />

      {/* Subtle Corner Controls: Audio Toggle & Skip Intro */}
      <div className="absolute bottom-6 right-5 sm:bottom-8 sm:right-8 z-10 flex items-center gap-3">
        <button
          type="button"
          onClick={handleToggleMute}
          aria-label={isMuted ? 'Unmute intro video' : 'Mute intro video'}
          aria-pressed={!isMuted}
          className="min-h-[44px] px-4 rounded-md bg-[#11161F]/80 backdrop-blur-md border border-[#EAD196]/45 text-[#F7F4EC] hover:text-[#F5E2AC] hover:border-[#F5E2AC] hover:bg-[#1A2230]/90 text-xs font-semibold uppercase tracking-[0.14em] whitespace-nowrap shrink-0 flex items-center gap-2 transition-all duration-200 cursor-pointer shadow-[0_6px_20px_rgba(0,0,0,0.55)] focus-visible:outline-2 focus-visible:outline-[#F5E2AC] focus-visible:outline-offset-2"
        >
          {isMuted ? (
            <>
              <VolumeX className="w-4 h-4 text-[#EAD196]" />
              <span>Unmute</span>
            </>
          ) : (
            <>
              <Volume2 className="w-4 h-4 text-[#EAD196]" />
              <span>Mute</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={beginExit}
          aria-label="Skip intro video"
          className="min-h-[44px] px-4 rounded-md bg-[#11161F]/80 backdrop-blur-md border border-[#EAD196]/45 text-[#F7F4EC] hover:text-[#F5E2AC] hover:border-[#F5E2AC] hover:bg-[#1A2230]/90 text-xs font-semibold uppercase tracking-[0.14em] whitespace-nowrap shrink-0 flex items-center gap-2 transition-all duration-200 cursor-pointer shadow-[0_6px_20px_rgba(0,0,0,0.55)] focus-visible:outline-2 focus-visible:outline-[#F5E2AC] focus-visible:outline-offset-2"
        >
          <span>Skip Intro</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#EAD196]" />
        </button>
      </div>

      {/* Subtle 18k Gold Playback Progress Hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-[#C8A45D]/15 overflow-hidden"
      >
        <div
          className="h-full w-full origin-left transition-transform duration-150 ease-linear"
          style={{
            background: 'var(--gradient-gilded-gold)',
            transform: `scaleX(${progress})`,
          }}
        />
      </div>
    </div>
  );
}
