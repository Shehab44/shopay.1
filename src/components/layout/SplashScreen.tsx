"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export default function SplashScreen({ children }: { children: React.ReactNode }) {
  const [showSplash, setShowSplash] = useState(true);
  const [isMounted, setIsMounted] = useState(false);

  const handleSkip = () => {
    setShowSplash(false);
    localStorage.setItem("hasSeenSplash", "true");
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsMounted(true);
      const hasSeenSplash = localStorage.getItem("hasSeenSplash");
      if (hasSeenSplash) {
        setShowSplash(false);
      }
    }, 0);

    const hasSeenSplashInitial = localStorage.getItem("hasSeenSplash");
    const onComplete = () => {
      setTimeout(handleSkip, 1400);
    };

    if (!hasSeenSplashInitial) {
      if (document.readyState === "complete") {
        onComplete();
      } else {
        window.addEventListener("load", onComplete);
        setTimeout(handleSkip, 3500);
      }
    }

    return () => {
      clearTimeout(timer);
      window.removeEventListener("load", onComplete);
    };
  }, []);

  if (!isMounted) return null;

  return (
    <>
      <AnimatePresence>
        {showSplash && (
          <motion.div
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white"
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            dir="rtl"
          >
            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              onClick={handleSkip}
              className="absolute top-6 left-6 text-white bg-[#1C1917]/70 px-4 py-1.5 rounded-lg text-xs font-semibold z-50 hover:bg-[#5C4033] cursor-pointer"
            >
              تخطي
            </motion.button>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="flex flex-col items-center text-center px-6"
            >
              <div className="w-16 h-16 rounded-lg bg-[#5C4033] text-white flex items-center justify-center text-3xl font-extrabold mb-4 border border-[#B87333]/40">
                ن
              </div>
              <div className="text-4xl sm:text-5xl font-extrabold text-[#5C4033] tracking-tight">
                شركة النور
              </div>
              <div
                className="text-xs font-bold text-[#B87333] tracking-[0.3em] uppercase mt-2"
                dir="ltr"
              >
                AL-NOOR STORE
              </div>
              <div className="mt-4 text-[#57534E] font-medium text-sm">
                تجارة الجملة والمفرق — البقاع / عنجر
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {!showSplash && children}
    </>
  );
}
