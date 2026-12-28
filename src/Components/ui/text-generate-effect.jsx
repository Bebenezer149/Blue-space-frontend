import { useEffect } from "react";
import { motion, stagger, useAnimate, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

// Aceternity UI Text Generate Effect with the site's existing reduced-motion preference.
export function TextGenerateEffect({ words, className, filter = true, duration = 0.45, as: Tag = "div", highlightWords = [] }) {
  const [scope, animate] = useAnimate();
  const reduceMotion = useReducedMotion();
  const wordsArray = words.split(" ");

  useEffect(() => {
    animate("span", { opacity: 1, filter: filter && !reduceMotion ? "blur(0px)" : "none" }, {
      duration: reduceMotion ? 0 : duration,
      delay: reduceMotion ? 0 : stagger(0.12),
    });
  }, [animate, duration, filter, reduceMotion, words]);

  return (
    <Tag ref={scope} className={cn("font-bold", className)}>
      {wordsArray.map((word, index) => (
        <motion.span key={`${word}-${index}`} className={cn("opacity-0", highlightWords.includes(word) && "text-blue-400")} style={{ filter: filter && !reduceMotion ? "blur(8px)" : "none" }}>
          {word}{index < wordsArray.length - 1 ? " " : ""}
        </motion.span>
      ))}
    </Tag>
  );
}
