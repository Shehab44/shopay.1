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

    // 1.5s intro duration, then smooth fade-out & slide-up
    const hideTimer = window.setTimeout(() => {
      setShowSplash(false);
    }, 1500);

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
            exit={{ opacity: 0, y: -32 }}
            transition={{ duration: 0.38, ease: [0.4, 0, 0.2, 1] }}
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-white pointer-events-none select-none overflow-hidden"
            aria-hidden="true"
            dir="ltr"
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

            {/* English-only Official ALNOOR STORE Logo */}
            <motion.div
              className="relative z-10 flex items-center justify-center px-6"
              initial={{ opacity: 0, scale: 0.9, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/alnoor-logo.svg"
                alt="ALNOOR STORE"
                className="w-[240px] sm:w-[310px] md:w-[360px] max-w-[82vw] h-auto block select-none"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
