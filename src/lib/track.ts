// Usage counts in PostHog: cookies only after a yes, no recording, no location. Off without a key.
import posthog from "posthog-js";

const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;

type Sent = {
  event: string;
  properties: Record<string, unknown>;
  $set?: Record<string, unknown>;
  $set_once?: Record<string, unknown>;
};

/** A friend's location and name travel after "#": no address may reach PostHog with it. */
const noHash = (values: Record<string, unknown> = {}) =>
  Object.fromEntries(
    Object.entries(values).map(([k, v]) => [
      k,
      typeof v === "string" && /^https?:\/\//.test(v) ? v.split("#")[0] : v,
    ]),
  );

export const scrub = <T extends Sent>(e: T): T => ({
  ...e,
  properties: { ...noHash(e.properties), $ip: null, $geoip_disable: true },
  ...(e.$set && { $set: noHash(e.$set) }),
  ...(e.$set_once && { $set_once: noHash(e.$set_once) }),
});

/** The visitor's answer to the cookie banner. */
export type Consent = "yes" | "no" | null;

export const persistenceFor = (consent: Consent) =>
  consent === "yes" ? "localStorage+cookie" : "memory";

/** Kept here too, for when storage is blocked. */
let answer: Consent | undefined;
const listeners = new Set<() => void>();

export function getConsent(): Consent {
  if (answer === undefined) {
    try {
      const saved = localStorage.getItem("consent");
      answer = saved === "yes" || saved === "no" ? saved : null;
    } catch {
      answer = null;
    }
  }
  return answer;
}

export function setConsent(next: Consent) {
  answer = next;
  try {
    if (next) localStorage.setItem("consent", next);
    else localStorage.removeItem("consent");
  } catch {
    // Storage blocked: the answer lasts until the page is reloaded.
  }
  // Going back to "memory" also erases what PostHog had stored.
  if (KEY) posthog.set_config({ persistence: persistenceFor(next) });
  listeners.forEach((l) => l());
}

export function subscribeConsent(onChange: () => void) {
  listeners.add(onChange);
  return () => void listeners.delete(onChange);
}

/** Without a key there is nothing to ask about. */
export const tracking = Boolean(KEY);

export function startTracking() {
  if (!KEY) return;
  posthog.init(KEY, {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com",
    persistence: persistenceFor(getConsent()),
    person_profiles: "identified_only", // and nobody is ever identified
    autocapture: false,
    rageclick: false,
    capture_pageview: true,
    capture_pageleave: false,
    capture_performance: false,
    capture_heatmaps: false,
    disable_session_recording: true,
    disable_surveys: true,
    advanced_disable_flags: true,
    disable_external_dependency_loading: true,
    before_send: (e) => e && scrub(e),
  });
}

type Name =
  "cafe_opened" | "filter_used" | "review_sent" | "link_shared" | "cafe_suggested" | "photo_sent";

export function track(event: Name, properties?: Record<string, string>) {
  if (KEY) posthog.capture(event, properties);
}
