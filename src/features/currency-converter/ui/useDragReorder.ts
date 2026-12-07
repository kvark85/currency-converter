import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type RefObject } from "react";

interface DragState {
  from: number;
  over: number;
  offset: number;
  pitch: number;
}

interface Session {
  pointerId: number;
  from: number;
  pitch: number;
  startY: number;
  lastY: number;
  startScroll: number;
  frame: number;
}

/** Distance from the list's top/bottom edge where dragging starts scrolling it. */
const AUTOSCROLL_EDGE = 48;
const AUTOSCROLL_SPEED = 8;

/**
 * Drag-to-reorder for a vertical list of equally tall rows, driven by a
 * handle in each row. Uses Pointer Events, so it works the same with a
 * finger, a pen and a mouse. The dragged row follows the pointer, the rows
 * it passes slide out of its way, and `onMove` is called once on drop.
 * Scrolls the list when the row is dragged near its top or bottom edge.
 */
export function useDragReorder(
  listRef: RefObject<HTMLElement | null>,
  count: number,
  onMove: (from: number, to: number) => void,
) {
  const [drag, setDrag] = useState<DragState | null>(null);
  const latest = useRef<DragState | null>(null);
  const session = useRef<Session | null>(null);

  function show(state: DragState | null) {
    latest.current = state;
    setDrag(state);
  }

  useEffect(() => () => cancelAnimationFrame(session.current?.frame ?? 0), []);

  function update() {
    const s = session.current;
    const list = listRef.current;
    if (!s || !list) return;
    const raw = s.lastY - s.startY + (list.scrollTop - s.startScroll);
    const offset = Math.min(Math.max(raw, -s.from * s.pitch), (count - 1 - s.from) * s.pitch);
    const over = s.from + Math.round(offset / s.pitch);
    show({ from: s.from, over, offset, pitch: s.pitch });
  }

  function autoscroll() {
    const s = session.current;
    const list = listRef.current;
    if (!s || !list) return;
    const { top, bottom } = list.getBoundingClientRect();
    const before = list.scrollTop;
    if (s.lastY < top + AUTOSCROLL_EDGE) list.scrollTop -= AUTOSCROLL_SPEED;
    else if (s.lastY > bottom - AUTOSCROLL_EDGE) list.scrollTop += AUTOSCROLL_SPEED;
    if (list.scrollTop !== before) update();
    s.frame = requestAnimationFrame(autoscroll);
  }

  function finish(commit: boolean) {
    const s = session.current;
    if (!s) return;
    cancelAnimationFrame(s.frame);
    session.current = null;
    const last = latest.current;
    // Both updates land in one render: rows take their new order as the drag styles go.
    show(null);
    if (commit && last && last.over !== last.from) onMove(last.from, last.over);
  }

  function handleProps(index: number) {
    return {
      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        const list = listRef.current;
        if (!list || session.current || (event.pointerType === "mouse" && event.button !== 0)) {
          return;
        }
        const rows = list.children;
        const first = rows[0]?.getBoundingClientRect();
        const second = rows[1]?.getBoundingClientRect();
        if (!first) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        const pitch = second ? second.top - first.top : first.height;
        session.current = {
          pointerId: event.pointerId,
          from: index,
          pitch,
          startY: event.clientY,
          lastY: event.clientY,
          startScroll: list.scrollTop,
          frame: requestAnimationFrame(autoscroll),
        };
        show({ from: index, over: index, offset: 0, pitch });
      },
      onPointerMove: (event: PointerEvent<HTMLElement>) => {
        const s = session.current;
        if (!s || event.pointerId !== s.pointerId) return;
        s.lastY = event.clientY;
        update();
      },
      onPointerUp: () => finish(true),
      onPointerCancel: () => finish(false),
      onLostPointerCapture: () => finish(true),
    };
  }

  /** Inline style for row `index`: where it should be drawn during a drag. */
  function rowStyle(index: number): CSSProperties | undefined {
    if (!drag) return undefined;
    const { from, over, offset, pitch } = drag;
    if (index === from) {
      return { transform: `translateY(${offset}px)`, zIndex: 1, position: "relative" };
    }
    let shift = 0;
    if (from < index && index <= over) shift = -pitch;
    else if (over <= index && index < from) shift = pitch;
    // Transitions only while dragging: on drop the rows re-render in their new
    // order with no transform, and must not animate from the old positions.
    return { transform: shift ? `translateY(${shift}px)` : undefined, transition: "transform 0.15s ease" };
  }

  return { draggingIndex: drag?.from ?? null, handleProps, rowStyle };
}
