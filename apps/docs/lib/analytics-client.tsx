"use client";

import { Suspense, useEffect, useSyncExternalStore } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import type { PostHog } from "posthog-js";

import { readConsent, subscribeConsent, type ConsentStatus } from "@/lib/consent";

let client: Promise<PostHog | null> | null = null;

// posthog-js is about a third of a docs page's scripts, so it is fetched only once a visitor has opted in.
function load(): Promise<PostHog | null> {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key) return Promise.resolve(null);
  client ??= import("posthog-js")
    .then(({ default: posthog }) => {
      // Consent can be withdrawn while the script is on its way.
      if (readConsent() !== "granted") {
        client = null;
        return null;
      }
      posthog.init(key, {
        api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "/ingest",
        ui_host: "https://eu.posthog.com",
        persistence: "memory",
        cookieless_mode: "always",
        // This mode ignores opt_out_capturing(), so every event, page leave included, is checked here as it is captured.
        before_send: (event) => (readConsent() === "granted" ? event : null),
        disable_session_recording: true,
        autocapture: false,
        capture_pageview: false,
        capture_pageleave: true,
        disable_surveys: true,
        advanced_disable_feature_flags: true,
        person_profiles: "identified_only",
      });
      return posthog;
    })
    .catch(() => {
      // Offline or blocked: the next page view tries again.
      client = null;
      return null;
    });
  return client;
}

/** Records one event for a visitor who opted in. For everyone else it does nothing and fetches nothing. */
export function recordEvent(name: "prompt_copied", properties: Record<string, string>) {
  if (readConsent() !== "granted") return;
  void load().then((posthog) => {
    posthog?.capture(name, properties);
  });
}

/** The visitor's analytics choice. The server and the first client render say "pending", so nothing loads before it is read. */
export function useConsentStatus(): ConsentStatus {
  return useSyncExternalStore(subscribeConsent, readConsent, () => "pending");
}

// Docs page views are the first step of the sales funnel. The same project receives /pro.
function PageViews() {
  const pathname = usePathname();
  const search = useSearchParams();
  useEffect(() => {
    const url = window.location.href;
    void load().then((posthog) => {
      if (!posthog || readConsent() !== "granted") return;
      posthog.capture("$pageview", { $current_url: url });
    });
  }, [pathname, search]);
  return null;
}

/**
 * Analytics runs only after the visitor opted in. Once consent is withdrawn, before_send drops every event. PostHog
 * keeps nothing in the browser, so there is nothing to clear.
 */
export function DocsAnalytics() {
  const status = useConsentStatus();
  if (status !== "granted") return null;
  return (
    <Suspense fallback={null}>
      <PageViews />
    </Suspense>
  );
}
