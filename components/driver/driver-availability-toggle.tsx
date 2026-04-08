"use client";

import { useState } from "react";

export function DriverAvailabilityToggle() {
  const [onBreak, setOnBreak] = useState(false);

  return (
    <div className="stack">
      <button className="button-secondary" type="button" onClick={() => setOnBreak((current) => !current)}>
        {onBreak ? "Return online" : "Toggle break mode"}
      </button>
      <span className="meta">{onBreak ? "Break mode enabled. Dispatch can see you as unavailable." : "Online and available for dispatch."}</span>
    </div>
  );
}
