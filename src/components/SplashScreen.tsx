import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';

interface SplashScreenProps {
  onComplete: () => void;
}

const SPLASH_VIDEO_SRC = '/assets/aistudio/Chennai_one_29f726c7.mp4';
// Hand off smoothly right after the pink-to-orange transition wipe (~4.3s)
const SPLASH_HANDOFF_SECONDS = 4.35;

export default function SplashScreen({ onComplete }: SplashScreenProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const completedRef = useRef(false);
  const [needsTap, setNeedsTap] = useState(false);

  const finishOnce = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onComplete();
  };

  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      video.currentTime = 0;
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          setNeedsTap(true);
        });
      }
    }

    // Safety fallback in case video stalls or autoplay is blocked
    const fallbackTimer = setTimeout(() => {
      finishOnce();
    }, 6500);

    return () => clearTimeout(fallbackTimer);
  }, []);

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.currentTime >= SPLASH_HANDOFF_SECONDS) {
      finishOnce();
    }
  };

  const handleOverlayTap = () => {
    if (needsTap && videoRef.current) {
      setNeedsTap(false);
      videoRef.current.play().catch(() => finishOnce());
    }
  };

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.45, ease: 'easeInOut' } }}
      onClick={handleOverlayTap}
      className="absolute inset-0 z-[100] bg-white flex items-center justify-center overflow-hidden select-none"
      id="chennai-one-splash-screen"
    >
      <video
        ref={videoRef}
        src={SPLASH_VIDEO_SRC}
        autoPlay
        muted
        playsInline
        preload="auto"
        onTimeUpdate={handleTimeUpdate}
        onEnded={finishOnce}
        onError={finishOnce}
        className="w-full h-full object-cover"
      />

      {needsTap && (
        <button
          type="button"
          onClick={handleOverlayTap}
          className="absolute bottom-14 left-1/2 -translate-x-1/2 bg-slate-900/80 text-white text-xs font-bold px-4 py-2 rounded-full backdrop-blur-sm cursor-pointer"
        >
          Tap to play opening animation
        </button>
      )}

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          finishOnce();
        }}
        className="absolute top-10 right-4 z-10 text-[11px] font-bold text-slate-600 hover:text-slate-900 bg-white/75 hover:bg-white backdrop-blur-sm px-3 py-1 rounded-full shadow-xs transition-all cursor-pointer"
      >
        Skip
      </button>
    </motion.div>
  );
}
