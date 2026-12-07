import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import styles from "./SwipePager.module.css";

export interface PagerPage {
  id: string;
  label: string;
  content: ReactNode;
}

interface SwipePagerProps {
  pages: PagerPage[];
  index: number;
  onIndexChange: (index: number) => void;
  /** Plays a one-time nudge towards the next page to show that it exists. */
  showHint: boolean;
  onHintDone: () => void;
}

const HINT_DELAY_MS = 900;

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Scroll position at which page `i` is snapped into place. */
function scrollTargetOf(scroller: HTMLElement, i: number): number {
  const pages = scroller.children;
  const max = scroller.scrollWidth - scroller.clientWidth;
  if (i <= 0) return 0;
  if (i >= pages.length - 1) return max;
  const page = pages[i] as HTMLElement;
  const centered = page.offsetLeft - (scroller.clientWidth - page.offsetWidth) / 2;
  return Math.min(Math.max(centered, 0), max);
}

/**
 * Horizontally swipeable full-width pages built on native scroll snapping, so
 * touch swipes, trackpads and momentum all behave like the platform does.
 * Dots below show where you are and switch pages; a one-time nudge on first
 * visit shows that there is more to swipe to.
 */
export function SwipePager({ pages, index, onIndexChange, showHint, onHintDone }: SwipePagerProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const indexRef = useRef(index);
  indexRef.current = index;
  /** False when every page fits on screen and there is nothing to swipe. */
  const [isPaged, setIsPaged] = useState(true);
  const [isHinting, setIsHinting] = useState(false);

  // Open on the page the user left the app on, without animating to it.
  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (scroller) scroller.scrollLeft = scrollTargetOf(scroller, indexRef.current);
  }, []);

  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const observer = new ResizeObserver(() => {
      setIsPaged(scroller.scrollWidth > scroller.clientWidth + 1);
      // Page widths changed, e.g. after rotating the phone: stay on the same page.
      scroller.scrollLeft = scrollTargetOf(scroller, indexRef.current);
    });
    observer.observe(scroller);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!showHint || !isPaged || index !== 0) return;
    if (prefersReducedMotion()) {
      onHintDone();
      return;
    }
    const timer = window.setTimeout(() => setIsHinting(true), HINT_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [showHint, isPaged, index, onHintDone]);

  function handleScroll() {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    let nearest = 0;
    for (let i = 1; i < pages.length; i++) {
      const distance = Math.abs(scroller.scrollLeft - scrollTargetOf(scroller, i));
      if (distance < Math.abs(scroller.scrollLeft - scrollTargetOf(scroller, nearest))) {
        nearest = i;
      }
    }
    if (nearest !== indexRef.current) onIndexChange(nearest);
  }

  function goTo(i: number) {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    scroller.scrollTo({
      left: scrollTargetOf(scroller, i),
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }

  return (
    <div className={styles.pager}>
      <div
        ref={scrollerRef}
        className={isHinting ? `${styles.scroller} ${styles.hinting}` : styles.scroller}
        onScroll={handleScroll}
        onPointerDown={() => setIsHinting(false)}
      >
        {pages.map((page, i) => {
          const isInactive = isPaged && i !== index;
          return (
            <div
              key={page.id}
              className={styles.page}
              role="group"
              aria-roledescription="page"
              aria-label={page.label}
              onAnimationEnd={
                i === 0
                  ? () => {
                      setIsHinting(false);
                      onHintDone();
                    }
                  : undefined
              }
            >
              {/* Off-screen pages are kept out of the tab order and the accessibility tree. */}
              <div className={styles.content} inert={isInactive}>
                {page.content}
              </div>
            </div>
          );
        })}
      </div>

      {isPaged && (
        <nav className={styles.dots} aria-label="Screens">
          {pages.map((page, i) => (
            <button
              key={page.id}
              type="button"
              className={styles.dot}
              aria-label={page.label}
              aria-current={i === index ? "page" : undefined}
              onClick={() => goTo(i)}
            />
          ))}
        </nav>
      )}
    </div>
  );
}
