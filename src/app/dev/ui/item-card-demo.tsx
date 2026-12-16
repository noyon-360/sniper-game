"use client";

import { useState } from "react";
import { ItemCard } from "@/components/ui/item-card";

const ITEMS = [
  { id: "iron", tag: "Iron · $0", title: "Iron sights", subtitle: "Lowest profile. No glint." },
  { id: "8x", tag: "8x · Equipped", title: "8x Variable", subtitle: "Balanced zoom and view." },
  { id: "12x", tag: "12x · $1,800", title: "12x Long-range", subtitle: "Unlocks at level 13." },
];

/** Selectable cards; the 12x card shows the locked state. */
export function ItemCardDemo() {
  const [selected, setSelected] = useState("8x");
  return (
    <div className="grid grid-cols-3 gap-4">
      {ITEMS.map((item) => (
        <ItemCard
          key={item.id}
          tag={item.tag}
          title={item.title}
          subtitle={item.subtitle}
          selected={selected === item.id}
          locked={item.id === "12x"}
          onSelect={() => setSelected(item.id)}
        />
      ))}
    </div>
  );
}
