import { useConversion } from "../model/useConversion";
import type { Side } from "../model/converterStore";
import { formatAmount, formatRate } from "../lib/format";
import { MoneyRow } from "./MoneyRow";
import { SwapButton } from "./SwapButton";
import { StatusBar } from "./StatusBar";
import styles from "./ConverterCard.module.css";

const ERROR_ID = "amount-error";

export function ConverterCard() {
  const {
    amount,
    from,
    to,
    recent,
    typedSide,
    valueIn,
    isInvalid,
    unitRate,
    updatedAt,
    status,
    setAmount,
    setFrom,
    setTo,
    swap,
  } = useConversion();

  const currencyOf = { from, to };

  function amountProps(row: Side) {
    const isTyped = row === typedSide;
    return {
      typed: isTyped ? amount : null,
      computed: valueIn(currencyOf[row]),
      errorId: isTyped && isInvalid ? ERROR_ID : undefined,
      recentCurrencies: recent,
      onAmountChange: (value: string) => setAmount(value, row),
    };
  }

  function spoken(row: Side) {
    if (row === typedSide) return amount;
    const value = valueIn(currencyOf[row]);
    return value === null ? null : formatAmount(value);
  }

  const fromText = spoken("from");
  const toText = spoken("to");

  return (
    <section className={styles.card} aria-labelledby="converter-title">
      <h1 id="converter-title" className={styles.title}>
        Currency Converter
      </h1>

      <MoneyRow
        id="from"
        label="You have"
        currency={from}
        onCurrencyChange={setFrom}
        {...amountProps("from")}
      />
      <SwapButton onClick={swap} />
      <MoneyRow
        id="to"
        label="You get"
        currency={to}
        onCurrencyChange={setTo}
        {...amountProps("to")}
      />

      {isInvalid && (
        <p id={ERROR_ID} className={styles.error} role="alert">
          Enter a positive number, e.g. 12.50
        </p>
      )}
      <p className={styles.rate}>
        {unitRate === null ? "Rate unavailable" : `1 ${from} = ${formatRate(unitRate)} ${to}`}
      </p>
      <StatusBar status={status} updatedAt={updatedAt} />

      <div className={styles.srOnly} aria-live="polite">
        {fromText !== null && toText !== null && `${fromText} ${from} = ${toText} ${to}`}
      </div>
    </section>
  );
}
