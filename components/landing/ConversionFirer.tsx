"use client";
import { useEffect } from "react";
import { analytics } from "@/lib/analytics";

/**
 * ConversionFirer
 * Drop this into any Server Component page to fire the Google Ads + GA4
 * conversion event the moment that page mounts in the browser.
 *
 * Used on /landing-page/thankyou so the conversion fires exactly once
 * when the thank-you URL is opened — not on every form interaction.
 */
export default function ConversionFirer() {
  useEffect(() => {
    // Deduplication Guard: Only fire if not already fired in this browser session
    const hasFired = sessionStorage.getItem("lead_conversion_fired");
    if (!hasFired) {
      analytics.trackLead({ formName: "landing_page_hero_form" });
      sessionStorage.setItem("lead_conversion_fired", "true");
    }
  }, []);

  return null;
}
