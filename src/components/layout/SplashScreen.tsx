"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";

const SESSION_KEY = "alnoor_intro_shown";

export default function SplashScreen({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [showSplash, setShowSplash] = useState(false);
  const startedRef = useRef(false);

  useEffect(() => {
    // Never show entrance animation on /admin/* routes
    if (pathname?.startsWith("/admin")) {
      const frame = window.requestAnimationFrame(() => {
        setShowSplash(false);
      });
      return () => window.cancelAnimationFrame(frame);
    }

    if (startedRef.current) {
      return;
    }

    try {
      if (sessionStorage.getItem(SESSION_KEY) === "1") {
        return;
      }
    } catch {
      return;
    }

    const startFrame = window.requestAnimationFrame(() => {
      if (startedRef.current) return;
      startedRef.current = true;
      try {
        sessionStorage.setItem(SESSION_KEY, "1");
      } catch {
        // Ignore storage errors in restricted browsing modes
      }
      setShowSplash(true);
    });

    return () => {
      window.cancelAnimationFrame(startFrame);
    };
  }, [pathname]);

  useEffect(() => {
    if (!showSplash) return;

    // Ultra-fast 0.9s duration, then auto fade-out & slide up
    const hideTimer = window.setTimeout(() => {
      setShowSplash(false);
    }, 900);

    return () => {
      window.clearTimeout(hideTimer);
    };
  }, [showSplash]);

  return (
    <>
      {/* Always render children immediately so products & assets load in background without blocking */}
      {children}

      <AnimatePresence>
        {showSplash && (
          <motion.div
            key="alnoor-intro-splash"
            initial={{ opacity: 1, y: 0 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -28 }}
            transition={{ duration: 0.28, ease: [0.4, 0, 0.2, 1] }}
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-white pointer-events-none select-none overflow-hidden"
            aria-hidden="true"
            dir="rtl"
          >
            {/* Matching ALNOOR STORE Watermark Layer (opacity: 0.045) */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                backgroundImage:
                  'url("/images/alnoor-pattern.webp"), url("/images/alnoor-pattern.jpg")',
                backgroundSize: "420px auto",
                backgroundRepeat: "repeat",
                filter: "grayscale(100%) contrast(135%)",
                mixBlendMode: "multiply",
                opacity: 0.045,
              }}
            />

            {/* Logo Mark + Brand Lockup */}
            <div className="relative z-10 flex flex-col items-center justify-center px-6 text-center">
              {/* Vector ALNOOR STORE Folded N + Ascending Copper Arrow */}
              <motion.svg
                viewBox="0 0 140 120"
                className="w-24 h-20 sm:w-28 sm:h-24 mb-4"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                initial={{ opacity: 0, y: 18, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              >
                {/* Middle Folded Espresso Depth (#463026) — sits behind both ascending ribbons */}
                <polygon points="42,42 62,42 86,106 66,106" fill="#463026" />

                {/* Left Espresso Leg (#5C4033) — cleanly overlaps top fold */}
                <polygon points="10,106 30,106 62,42 42,42" fill="#5C4033" />

                {/* Ascending Copper Arrow Ribbon (#B87333) — cleanly overlaps bottom fold */}
                <motion.polygon
                  points="66,106 86,106 117,44 127,49 121.5,15 91,31 101,36"
                  fill="#B87333"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.38, delay: 0.07, ease: [0.22, 1, 0.36, 1] }}
                />
              </motion.svg>

              {/* Brand Typography Reveal */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.32, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-col items-center"
              >
                <span className="text-2xl sm:text-3xl font-extrabold text-[#1C1917] tracking-tight leading-none">
                  متجر النور
                </span>
                <div className="mt-2 flex flex-col items-center" dir="ltr">
                  <span className="text-base sm:text-lg font-extrabold text-[#1C1917] tracking-[0.14em] leading-none">
                    ALNOOR
                  </span>
                  <span className="text-[10px] sm:text-[11px] font-bold text-[#B87333] tracking-[0.42em] mt-1 leading-none">
                    STORE
                  </span>
                </div>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
