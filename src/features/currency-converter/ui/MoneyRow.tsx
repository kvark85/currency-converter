import type { Currency } from "../lib/currencies";
import { AmountInput } from "./AmountInput";
import { CurrencyField } from "./CurrencyField";
import styles from "./MoneyRow.module.css";

interface MoneyRowProps {
  id: string;
  label: string;
  /** Text typed by the user, or null when this row shows the computed value. */
  typed: string | null;
  computed: number | null;
  errorId?: string;
  currency: Currency;
  recentCurrencies: Currency[];
  onAmountChange: (amount: string) => void;
  onCurrencyChange: (currency: Currency) => void;
}

export function MoneyRow({
  id,
  label,
  typed,
  computed,
  errorId,
  currency,
  recentCurrencies,
  onAmountChange,
  onCurrencyChange,
}: MoneyRowProps) {
  return (
    <div className={styles.row}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <div className={styles.controls}>
        <AmountInput
          id={id}
          className={styles.input}
          longClassName={styles.long}
          typed={typed}
          computed={computed}
          errorId={errorId}
          onChange={onAmountChange}
        />
        <CurrencyField
          id={`${id}-currency`}
          label={`${label}, currency`}
          value={currency}
          recentCurrencies={recentCurrencies}
          onChange={onCurrencyChange}
        />
      </div>
    </div>
  );
}
