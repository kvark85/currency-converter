import { getTypedSide, useConverterStore } from "./converterStore";
import { useRatesQuery } from "./useRatesQuery";
import { FALLBACK_RATES_USD } from "../api/ratesApi";
import { getRatesStatus, getUnitRate, parseAmount } from "../lib/conversion";
import type { Currency } from "../lib/currencies";

export type { RatesStatus } from "../lib/conversion";

export function useConversion() {
  const state = useConverterStore();
  const { data, isPending, isFetching, isError, isPaused } = useRatesQuery();

  const { amount, base, from, to } = state;
  const rates = data?.rates ?? FALLBACK_RATES_USD;
  const typed = parseAmount(amount);

  /** The typed amount converted into `currency`, or null if it can't be. */
  function valueIn(currency: Currency): number | null {
    const rate = getUnitRate(base, currency, rates);
    return typed === null || rate === null ? null : typed * rate;
  }

  return {
    ...state,
    valueIn,
    /** Converter row showing the typed text, or null when both rows are computed. */
    typedSide: getTypedSide(state),
    isInvalid: typed === null && amount.trim() !== "",
    unitRate: getUnitRate(from, to, rates),
    updatedAt: data?.updatedAt ?? null,
    status: getRatesStatus({
      hasLiveRates: !!data,
      isLoading: isPending,
      isFetching,
      // A paused request means the device is offline.
      isError: isError || isPaused,
    }),
  };
}
