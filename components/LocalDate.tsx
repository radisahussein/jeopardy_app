"use client";

import { useSyncExternalStore } from "react";

const noSubscription = () => () => {};

/**
 * A date as "18 Dec" in the reader's time zone, with the year only when it is not this year.
 * The server has no reader time zone, so it renders UTC and the client re-renders in its own zone after hydration.
 */
export default function LocalDate({ iso }: { iso: string }) {
  const timeZone = useSyncExternalStore(noSubscription, () => undefined, () => "UTC");
  const date = new Date(iso);
  const sameYear = date.getFullYear() === new Date().getFullYear();
  const text = date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: sameYear ? undefined : "numeric",
    timeZone,
  });
  return <time dateTime={iso}>{text}</time>;
}
