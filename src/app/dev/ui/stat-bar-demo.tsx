"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { StatBar } from "@/components/ui/stat-bar";

const LEVELS = [5, 25, 50, 75, 100];

/** Lets you click through values to check that the StatBar fill animates. */
export function StatBarDemo() {
  const [value, setValue] = useState(72);
  return (
    <div className="flex flex-col gap-4">
      <StatBar label="Steadiness" value={value} />
      <StatBar
        label="Detection"
        value={value}
        display={value > 66 ? "High" : "Low"}
        tone="danger"
      />
      <StatBar label="Breath" value={value} display={`${(value / 20).toFixed(1)} s`} tone="info" />
      <div className="flex flex-wrap gap-2">
        {LEVELS.map((v) => (
          <Button key={v} variant="secondary" onClick={() => setValue(v)}>
            {v}
          </Button>
        ))}
        <Button variant="ghost" onClick={() => setValue(Math.round(Math.random() * 100))}>
          Random
        </Button>
      </div>
    </div>
  );
}
