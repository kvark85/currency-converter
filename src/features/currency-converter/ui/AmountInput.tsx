import { useEffect, useRef, useState } from "react";
import { formatAmount, groupDigits } from "../lib/format";

interface AmountInputProps {
  id: string;
  /** Text typed by the user, or null when this input shows a computed value. */
  typed: string | null;
  computed: number | null;
  className?: string;
  /** Added when the shown value is long, so it can be set in a smaller font. */
  longClassName?: string;
  errorId?: string;
  onChange: (amount: string) => void;
}

/**
 * Amount text field: shows either what the user typed or a computed value,
 * groups thousands while not editing, and selects everything on focus so a
 * new number can be typed straight over the old one.
 */
export function AmountInput({
  id,
  typed,
  computed,
  className,
  longClassName,
  errorId,
  onChange,
}: AmountInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const selectOnClick = useRef(false);
  const [isFocused, setIsFocused] = useState(false);

  const text = typed ?? (computed === null ? "" : formatAmount(computed));
  // Grouping is dropped while editing so the caret doesn't jump around.
  const value = isFocused ? text.replaceAll(" ", "") : groupDigits(text);

  // After render, because ungrouping the value on focus resets the selection.
  useEffect(() => {
    if (isFocused) inputRef.current?.select();
  }, [isFocused]);

  return (
    <input
      ref={inputRef}
      id={id}
      className={[className, value.length > 9 && longClassName].filter(Boolean).join(" ")}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      placeholder="0"
      value={value}
      aria-invalid={errorId !== undefined}
      aria-describedby={errorId}
      onChange={(event) => onChange(event.target.value)}
      onMouseDown={() => {
        selectOnClick.current = !isFocused;
      }}
      onClick={() => {
        // The first click places a caret and loses the selection; restore it.
        if (selectOnClick.current) inputRef.current?.select();
        selectOnClick.current = false;
      }}
      onFocus={() => setIsFocused(true)}
      onBlur={() => setIsFocused(false)}
    />
  );
}
