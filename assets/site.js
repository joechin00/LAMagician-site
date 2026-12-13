// LAMagician service pages - shared behavior (reel lightbox + booking form).
// Same Web3Forms setup as the homepage; adds the page the inquiry came from.

// ---- Visit counting (Cloudflare Web Analytics: free, no cookies, no banner needed) ----
// Token from https://dash.cloudflare.com/?to=/:account/web-analytics. Leave empty to turn counting off.
const CF_ANALYTICS_TOKEN = "c21a6136e5a84ade83b0c2b65f924cae";
(function () {
  if (!CF_ANALYTICS_TOKEN) return;
  const s = document.createElement("script");
  s.type = "module";
  s.src = "https://static.cloudflareinsights.com/beacon.min.js?token=" + encodeURIComponent(CF_ANALYTICS_TOKEN);
  document.head.appendChild(s);
})();

(function () {
  const trigger = document.querySelectorAll("[data-reel]");
  const overlay = document.getElementById("reelOverlay");
  if (!overlay || !trigger.length) return;
  const closeBtn = document.getElementById("reelClose");
  const video = document.getElementById("reelVideo");
  let last = null;
  const open = (e) => {
    e.preventDefault();
    last = e.currentTarget;
    overlay.hidden = false;
    overlay.classList.add("is-open");
    video.src = video.dataset.src + "&autoplay=1";
    closeBtn.focus();
  };
  const close = () => {
    video.src = "";
    overlay.classList.remove("is-open");
    overlay.hidden = true;
    if (last) last.focus();
  };
  trigger.forEach((t) => t.addEventListener("click", open));
  closeBtn.addEventListener("click", close);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && overlay.classList.contains("is-open")) close(); });
})();

(function () {
  const form = document.getElementById("bookingForm");
  if (!form) return;
  const ENDPOINT = "https://api.web3forms.com/submit";
  const ACCESS_KEY = "0edf9ff7-16ef-4ab9-90e3-d2f0af935fc2";
  const status = document.getElementById("bookingStatus");
  const btn = form.querySelector('button[type="submit"]');
  const btnLabel = btn.innerHTML;
  const show = (kind, html) => {
    status.className = "form-status form-status--" + kind;
    status.innerHTML = html;
    status.hidden = false;
  };
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = form.elements;
    const name = f.name.value.trim();
    const contact = f.contact.value.trim();
    const page = form.dataset.page || location.pathname;
    const ads = window.LAMads;
    const source = form.dataset.source || (ads && ads.fromAd() ? "Google Ads" : "");
    const payload = {
      access_key: ACCESS_KEY,
      subject: (source ? "[" + source + "] " : "") +
        "New LAMagician inquiry: " + f.event_type.value +
        (f.event_date.value ? ", " + f.event_date.value : "") +
        (name ? " (" + name + ")" : ""),
      from_name: "LAMagician website",
      botcheck: f.botcheck.checked ? "1" : "",
      "Name": name,
      "Email or phone": contact,
      "Event date": f.event_date.value,
      "Event type": f.event_type.value,
      "Venue or city": f.venue_or_city.value.trim(),
      "Guest count": f.guest_count.value,
      "Anything else": f.details.value.trim(),
      "Sent from page": page,
      "Lead source": source || "Website"
    };
    if (ads) Object.assign(payload, ads.fields());
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) payload.email = contact;
    btn.disabled = true;
    btn.textContent = "Sending...";
    status.hidden = true;
    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === false) throw new Error(data.message || ("HTTP " + res.status));
      if (ads) ads.convert("form");
      form.reset();
      btn.textContent = "Sent";
      show("ok", "Got it. I&rsquo;ll reply within 24 hours, usually the same day.");
    } catch (err) {
      btn.disabled = false;
      btn.innerHTML = btnLabel;
      show("err", "That didn&rsquo;t go through. Please email <a href=\"mailto:joseph@lamagician.com\">joseph@lamagician.com</a> or call 77-333-MAGIC (773-336-2442).");
    }
  });
})();
