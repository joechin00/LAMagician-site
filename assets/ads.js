// LAMagician - Google Ads tracking and lead-source stamping.
// Loaded on every page that has a booking form. Two jobs:
//   1. Remember when a visitor arrived from a Google ad (gclid / utm tags), for 90 days,
//      so the inquiry email says "Google Ads" and which campaign, even if they come back later.
//   2. Report conversions to Google Ads: form sent, phone tap, email tap.
// Until GOOGLE_ADS_ID is filled in, job 2 is switched off and nothing loads from Google.

// ---- Fill these in from Google Ads > Goals > Conversions (see Website/GOOGLE-ADS-SETUP.md in the workspace) ----
const GOOGLE_ADS_ID = "";          // like "AW-123456789"
const CONVERSION_LABELS = {
  form: "",                        // "Booking form sent"  - primary conversion
  phone: "",                       // "Phone tap"          - secondary
  email: ""                        // "Email tap"          - secondary
};
const FORM_VALUE = 80;             // rough value of one inquiry in USD, helps Google learn later

(function () {
  const KEY = "lam_ad_touch";
  const MAX_AGE = 90 * 24 * 60 * 60 * 1000;
  const params = new URLSearchParams(location.search);
  const get = (k) => (params.get(k) || "").slice(0, 200);

  const clickId = get("gclid") || get("gbraid") || get("wbraid");
  const utmSource = get("utm_source").toLowerCase();
  const utmMedium = get("utm_medium").toLowerCase();
  const fromAd = !!clickId || (utmSource === "google" && /^(cpc|ppc|paid|ads?)$/.test(utmMedium));

  // Last ad click wins. A normal visit never erases an earlier ad click.
  if (fromAd) {
    const touch = {
      campaign: get("utm_campaign"),
      keyword: get("utm_term"),
      ad: get("utm_content"),
      clickId: clickId,
      landing: location.pathname,
      at: Date.now()
    };
    try { localStorage.setItem(KEY, JSON.stringify(touch)); } catch (e) {}
  }

  const readTouch = () => {
    try {
      const t = JSON.parse(localStorage.getItem(KEY) || "null");
      if (t && Date.now() - t.at < MAX_AGE) return t;
    } catch (e) {}
    return null;
  };

  // ---- Google tag (only when an ID is set) ----
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  if (GOOGLE_ADS_ID) {
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GOOGLE_ADS_ID);
    document.head.appendChild(s);
    gtag("js", new Date());
    gtag("config", GOOGLE_ADS_ID);
  }

  const convert = (kind) => {
    const label = CONVERSION_LABELS[kind];
    if (!GOOGLE_ADS_ID || !label) return;
    const data = { send_to: GOOGLE_ADS_ID + "/" + label };
    if (kind === "form") { data.value = FORM_VALUE; data.currency = "USD"; }
    gtag("event", "conversion", data);
  };

  // Phone and email taps anywhere on the page
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest('a[href^="tel:"], a[href^="mailto:"]');
    if (!a) return;
    convert(a.getAttribute("href").indexOf("tel:") === 0 ? "phone" : "email");
  }, true);

  // Used by the booking form scripts
  window.LAMads = {
    // Extra fields for the inquiry email. Empty object when the visitor never clicked an ad.
    fields: () => {
      const t = readTouch();
      if (!t) return {};
      const days = Math.floor((Date.now() - t.at) / 86400000);
      return {
        "Ad click": "Google Ads" +
          (t.campaign ? " / " + t.campaign : "") +
          (t.keyword ? " / keyword: " + t.keyword : "") +
          (t.ad ? " / ad: " + t.ad : ""),
        "Ad landing page": t.landing,
        "Days since ad click": String(days)
      };
    },
    fromAd: () => !!readTouch(),
    convert: convert
  };
})();
