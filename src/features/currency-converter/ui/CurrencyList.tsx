import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useConversion } from "../model/useConversion";
import { CURRENCY_FLAGS, CURRENCY_NAMES, type Currency } from "../lib/currencies";
import { AmountInput } from "./AmountInput";
import { StatusBar } from "./StatusBar";
import { useDragReorder } from "./useDragReorder";
import styles from "./CurrencyList.module.css";

const ERROR_ID = "list-amount-error";
const HANDLE_HINT_ID = "list-handle-hint";

function GripIcon() {
  return (
    <svg className={styles.grip} viewBox="0 0 12 20" aria-hidden="true">
      {[4, 10, 16].map((y) =>
        [3, 9].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" />),
      )}
    </svg>
  );
}

/** Every currency at once: type into any row and the rest follow; rows can be reordered. */
export function CurrencyList() {
  const {
    amount,
    base,
    order,
    valueIn,
    isInvalid,
    updatedAt,
    status,
    setAmountIn,
    moveCurrency,
  } = useConversion();

  const listRef = useRef<HTMLUListElement>(null);
  const handleRefs = useRef(new Map<Currency, HTMLButtonElement>());
  const [announcement, setAnnouncement] = useState("");
  /** Handle to keep focused after a keyboard move re-renders the list. */
  const refocus = useRef<Currency | null>(null);

  function move(from: number, to: number) {
    const code = order[from];
    if (!code) return;
    moveCurrency(from, to);
    setAnnouncement(`${code} moved to position ${to + 1} of ${order.length}`);
  }

  const { draggingIndex, handleProps, rowStyle } = useDragReorder(listRef, order.length, move);

  // Moving a row moves its DOM node, which can drop focus from the handle.
  useEffect(() => {
    if (!refocus.current) return;
    handleRefs.current.get(refocus.current)?.focus();
    refocus.current = null;
  }, [order]);

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const target =
      event.key === "ArrowUp" ? index - 1 : event.key === "ArrowDown" ? index + 1 : null;
    if (target === null) return;
    event.preventDefault();
    if (target < 0 || target >= order.length) return;
    refocus.current = order[index] ?? null;
    move(index, target);
  }

  return (
    <section className={styles.card} aria-labelledby="list-title">
      <h2 id="list-title" className={styles.title}>
        All currencies
      </h2>
      <p id={HANDLE_HINT_ID} className={styles.srOnly}>
        Drag, or press the up and down arrow keys, to move this currency in the list.
      </p>

      <ul ref={listRef} className={styles.list}>
        {order.map((code, index) => {
          const isBase = code === base;
          return (
            <li
              key={code}
              className={styles.row}
              data-dragging={index === draggingIndex || undefined}
              data-base={isBase || undefined}
              style={rowStyle(index)}
            >
              <button
                ref={(node) => {
                  if (node) handleRefs.current.set(code, node);
                  else handleRefs.current.delete(code);
                }}
                type="button"
                className={styles.handle}
                aria-label={`Move ${code}`}
                aria-describedby={HANDLE_HINT_ID}
                onKeyDown={(event) => handleKeyDown(event, index)}
                {...handleProps(index)}
              >
                <GripIcon />
              </button>
              <img className={styles.flag} src={CURRENCY_FLAGS[code]} alt="" />
              <label className={styles.currency} htmlFor={`list-${code}`}>
                <span className={styles.code}>{code}</span>
                <span className={styles.name}>{CURRENCY_NAMES[code]}</span>
              </label>
              <AmountInput
                id={`list-${code}`}
                className={styles.input}
                longClassName={styles.long}
                typed={isBase ? amount : null}
                computed={valueIn(code)}
                errorId={isBase && isInvalid ? ERROR_ID : undefined}
                onChange={(value) => setAmountIn(value, code)}
              />
            </li>
          );
        })}
      </ul>

      <footer className={styles.footer}>
        {isInvalid && (
          <p id={ERROR_ID} className={styles.error} role="alert">
            Enter a positive number, e.g. 12.50
          </p>
        )}
        <StatusBar status={status} updatedAt={updatedAt} />
      </footer>

      <div className={styles.srOnly} aria-live="polite">
        {announcement}
      </div>
    </section>
  );
}
