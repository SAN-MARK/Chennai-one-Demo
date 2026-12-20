import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';

interface SplashScreenProps {
  onComplete: () => void;
}

const SPLASH_VIDEO_SRC = '/assets/aistudio/splash_clean.mp4';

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

    // Safety fallback if browser stalls playback
    const fallbackTimer = setTimeout(() => {
      finishOnce();
    }, 5000);

    return () => clearTimeout(fallbackTimer);
  }, []);

  const handleTap = () => {
    if (needsTap && videoRef.current) {
      setNeedsTap(false);
      videoRef.current.play().catch(() => finishOnce());
    } else {
      finishOnce();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.35, ease: 'easeOut' } }}
      onClick={handleTap}
      className="absolute inset-0 z-[100] flex items-center justify-center overflow-hidden select-none cursor-pointer bg-gradient-to-br from-[#ec0e73] via-[#f41645] to-[#ff4d12]"
      id="chennai-one-splash-screen"
    >
      <video
        ref={videoRef}
        src={SPLASH_VIDEO_SRC}
        autoPlay
        muted
        playsInline
        preload="auto"
        onEnded={finishOnce}
        onError={finishOnce}
        className="w-full h-full object-cover"
      />

      {needsTap && (
        <button
          type="button"
          onClick={handleTap}
          className="absolute bottom-14 left-1/2 -translate-x-1/2 bg-white/90 text-slate-900 text-xs font-bold px-4 py-2 rounded-full shadow-lg cursor-pointer"
        >
          Tap to start
        </button>
      )}
    </motion.div>
  );
}
