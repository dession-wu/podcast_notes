"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ReactNode } from "react";

/** Keep focus and tab semantics on the stable parent; only the content moves. */
export default function ContentTransition({ contentKey, children }: {contentKey: string | number; children: ReactNode}) {
  const reduced = useReducedMotion();
  return <AnimatePresence mode="wait" initial={false}>
    <motion.div key={contentKey}
      initial={reduced ? {opacity:1} : {opacity:0,y:10}}
      animate={{opacity:1,y:0}} exit={reduced ? {opacity:1} : {opacity:0,y:7}}
      transition={{duration:reduced ? 0 : .16,ease:[.22,1,.36,1]}}
      className="pn-content-transition">
      {children}
    </motion.div>
  </AnimatePresence>;
}

export function TransitionTitle({lines}: {lines: string[]}) {
  const reduced=useReducedMotion();
  return <h3 className="pn-transition-title">{lines.map((line,index)=><motion.span key={index}
    initial={reduced?false:{opacity:0,y:12}} animate={{opacity:1,y:0}} exit={reduced?undefined:{opacity:0,y:9}}
    transition={{duration:reduced?0:.18,delay:reduced?0:index*.05,ease:[.22,1,.36,1]}}>{line}</motion.span>)}</h3>;
}
