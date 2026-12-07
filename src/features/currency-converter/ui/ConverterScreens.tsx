import { SwipePager } from "../../../shared/ui/SwipePager/SwipePager";
import { useConverterStore, type Screen } from "../model/converterStore";
import { ConverterCard } from "./ConverterCard";
import { CurrencyList } from "./CurrencyList";
import styles from "./ConverterScreens.module.css";

const PAGES = [
  { id: "converter", label: "Converter", content: <ConverterCard /> },
  { id: "list", label: "All currencies", content: <CurrencyList /> },
];

/** The two-row converter and the list of all currencies, one swipe apart. */
export function ConverterScreens() {
  const screen = useConverterStore((state) => state.screen);
  const setScreen = useConverterStore((state) => state.setScreen);
  const swipeHintSeen = useConverterStore((state) => state.swipeHintSeen);
  const markSwipeHintSeen = useConverterStore((state) => state.markSwipeHintSeen);

  return (
    <main className={styles.screens}>
      <SwipePager
        pages={PAGES}
        index={screen}
        onIndexChange={(index) => setScreen(index as Screen)}
        showHint={!swipeHintSeen}
        onHintDone={markSwipeHintSeen}
      />
    </main>
  );
}
