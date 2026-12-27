/** @jsxImportSource preact */
import { useState } from "preact/hooks";
import { Carousel } from "./carousel.tsx";

const LUNCH = ["Tuna", "Salmon", "Egg", "Squid", "Yellowtail", "Eel"];
const DINNER = ["Urchin", "Roe", "Shrimp", "Octopus", "Mackerel", "Scallop", "Crab"];

export function App() {
  const [items, setItems] = useState(LUNCH);

  return (
    <>
      <Carousel key={items.join()} items={items} />
      <p>
        <button
          type="button"
          onClick={() => setItems(items === LUNCH ? DINNER : LUNCH)}
        >
          Change the menu
        </button>
      </p>
    </>
  );
}
