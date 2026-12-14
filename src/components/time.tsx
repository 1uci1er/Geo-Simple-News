import { useEffect, useState } from "react";

export function LocalTime({ iso }: { iso: string }) {
  const [label, setLabel] = useState("—");

  useEffect(() => {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
      setLabel("");
      return;
    }
    const diff = Date.now() - date.getTime();
    const mins = Math.round(diff / 60000);
    if (mins < 1) setLabel("just now");
    else if (mins < 60) setLabel(`${mins}m ago`);
    else if (mins < 60 * 36) setLabel(`${Math.round(mins / 60)}h ago`);
    else if (mins < 60 * 24 * 7) setLabel(`${Math.round(mins / (60 * 24))}d ago`);
    else {
      setLabel(
        date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }),
      );
    }
  }, [iso]);

  if (!iso) return null;
  return <time dateTime={iso}>{label}</time>;
}

export function TodayLine() {
  const [label, setLabel] = useState("Today’s briefing");
  useEffect(() => {
    setLabel(
      new Date().toLocaleDateString("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
    );
  }, []);
  return <p className="font-serif text-xl leading-tight text-ink">{label}</p>;
}
