"use client";

import { motion, useReducedMotion } from "motion/react";
import { usePathname } from "next/navigation";

/** Soft entrance for each page: content rises a few pixels and fades in. Off when reduced motion is on. */
export function PageFade({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const reduce = useReducedMotion();
  return (
    <motion.div
      key={path}
      initial={reduce ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
