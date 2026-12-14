import { createElement, useEffect, useRef, type CSSProperties, type ReactNode } from "react";

type Tag = "div" | "li" | "section" | "article" | "p" | "h2";

/**
 * Fades and lifts its content in as it scrolls into view.
 * Hidden state only applies when <html> has the "motion" class (set before paint,
 * and only when the visitor hasn't asked for reduced motion), so no-JS and
 * reduced-motion visitors always see the content.
 */
export function Reveal({
  as = "div",
  delay = 0,
  className,
  children,
}: {
  as?: Tag;
  delay?: number;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      node.dataset.in = "1";
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            (entry.target as HTMLElement).dataset.in = "1";
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);

  return createElement(
    as,
    {
      ref,
      className: ["reveal", className].filter(Boolean).join(" "),
      style: { "--d": `${delay}ms` } as CSSProperties,
    },
    children,
  );
}
