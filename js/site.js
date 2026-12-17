/* ==========================================================================
   Change Through Pain — Landing Page Interactivity
   Mobile drawer, interactive 6-Facet Compass preview, PWA install, Netlify form
   ========================================================================== */

(function () {
  "use strict";

  const { FACETS, renderCompassSvg } = window.CTP_FRAMEWORK;

  /* 1. Mobile Navigation Drawer */
  const menuToggle = document.getElementById("menu-toggle");
  const mobileDrawer = document.getElementById("mobile-drawer");

  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener("click", () => {
      const isOpen = mobileDrawer.classList.toggle("is-open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
    });

    mobileDrawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        mobileDrawer.classList.remove("is-open");
        menuToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* 2. Interactive 6-Facet Compass Preview */
  const svgContainer = document.getElementById("landing-compass-svg");
  const pillsContainer = document.getElementById("landing-facet-pills");
  const spotlightContainer = document.getElementById("landing-facet-spotlight");

  const sampleScores = {};
  FACETS.forEach((f) => {
    sampleScores[f.id] = f.sampleScore;
  });

  let activeFacetId = "mental";

  function renderPreview() {
    if (!svgContainer || !pillsContainer || !spotlightContainer) return;

    svgContainer.innerHTML = renderCompassSvg({
      scores: sampleScores,
      activeFacetId,
      theme: "dark",
      size: 340,
      interactive: true
    });

    svgContainer.querySelectorAll("[data-facet-dot], [data-facet-label]").forEach((el) => {
      el.addEventListener("click", () => {
        const id = el.getAttribute("data-facet-dot") || el.getAttribute("data-facet-label");
        if (id) {
          activeFacetId = id;
          renderPreview();
        }
      });
    });

    pillsContainer.innerHTML = FACETS.map(
      (f) =>
        `<button type="button" class="facet-pill" data-facet-pill="${f.id}" aria-pressed="${
          f.id === activeFacetId ? "true" : "false"
        }">${f.name}</button>`
    ).join("");

    pillsContainer.querySelectorAll("[data-facet-pill]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeFacetId = btn.getAttribute("data-facet-pill");
        renderPreview();
      });
    });

    const active = FACETS.find((f) => f.id === activeFacetId) || FACETS[0];
    spotlightContainer.innerHTML = `
      <div class="facet-spotlight__head">
        <span class="facet-spotlight__name">${active.name}</span>
        <span class="facet-spotlight__score">Sample Baseline: ${active.sampleScore}/10</span>
      </div>
      <p class="facet-spotlight__question">&ldquo;${active.question}&rdquo;</p>
      <p class="facet-spotlight__action"><strong>Weekly practice example:</strong> ${active.practice}</p>
    `;
  }

  renderPreview();

  /* 3. Smart PWA Install Button */
  const installBtn = document.getElementById("landing-install-btn");
  const installGuide = document.getElementById("landing-install-guide");
  const installGuideText = document.getElementById("landing-install-guide-text");

  if (installBtn && window.CTP_PWA) {
    let currentState = { canPrompt: false, isStandalone: false, isIOS: false };

    window.CTP_PWA.onInstallStateChange((state) => {
      currentState = state;
      if (state.isStandalone) {
        installBtn.textContent = "App Installed — Open Compass";
      } else if (state.canPrompt) {
        installBtn.textContent = "Install App on This Device";
      } else {
        installBtn.textContent = "How to Install on Phone or Desktop";
      }
    });

    installBtn.addEventListener("click", async () => {
      if (currentState.isStandalone) {
        window.location.href = "/app";
        return;
      }

      if (currentState.canPrompt) {
        const res = await window.CTP_PWA.triggerInstall();
        if (res.outcome === "accepted" && installGuide && installGuideText) {
          installGuide.hidden = false;
          installGuideText.innerHTML =
            "<strong>Installed.</strong> You can now launch <em>Life Compass</em> directly from your home screen or apps menu, even offline.";
        }
        return;
      }

      if (installGuide && installGuideText) {
        installGuide.hidden = !installGuide.hidden;
        installBtn.setAttribute("aria-expanded", String(!installGuide.hidden));
        if (currentState.isIOS) {
          installGuideText.innerHTML =
            "<strong>On iPhone / iPad (Safari):</strong> Tap the <strong>Share</strong> icon at the bottom of Safari, scroll down, and tap <strong>Add to Home Screen</strong>. Then open <strong>Life Compass</strong> directly from your home screen.";
        } else {
          installGuideText.innerHTML =
            "<strong>Install directly in your browser:</strong> Open <a href='/app' style='color:#d9b864;text-decoration:underline;'>Life Compass</a>, then tap your browser's <strong>Install</strong> icon in the address bar (Chrome/Edge) or choose <strong>Add to Home Screen</strong> from the browser menu (Android/iOS Safari).";
        }
      }
    });
  }

  /* 4. Prefill Compass Snapshot when arriving from /app */
  const snapshotField = document.getElementById("intake-snapshot");
  const snapshotDisclosure = document.getElementById("snapshot-disclosure");
  const snapshotBanner = document.getElementById("snapshot-loaded-banner");
  const facetSelect = document.getElementById("intake-facet");

  try {
    const pendingBrief = sessionStorage.getItem("ctp_pending_coaching_brief");
    const pendingFacet = sessionStorage.getItem("ctp_pending_primary_facet");
    if (pendingBrief && snapshotField) {
      snapshotField.value = pendingBrief;
      if (snapshotDisclosure) snapshotDisclosure.open = true;
      if (snapshotBanner) snapshotBanner.classList.add("is-visible");
      if (pendingFacet && facetSelect) {
        const match = Array.from(facetSelect.options).find(
          (opt) => opt.value.toLowerCase() === pendingFacet.toLowerCase()
        );
        if (match) facetSelect.value = match.value;
      }
      sessionStorage.removeItem("ctp_pending_coaching_brief");
      sessionStorage.removeItem("ctp_pending_primary_facet");
    }
  } catch (_) {
    // Ignore storage access restrictions
  }

  /* 5. Netlify Forms AJAX Submission (gracefully degrades to /thank-you) */
  const intakeForm = document.getElementById("coaching-intake-form");
  const statusBox = document.getElementById("intake-status");
  const submitBtn = document.getElementById("intake-submit-btn");

  if (intakeForm && statusBox && submitBtn) {
    intakeForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      statusBox.className = "form-status";
      statusBox.textContent = "";

      const originalLabel = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = "Sending to Bradley...";

      try {
        const formData = new FormData(intakeForm);
        const body = new URLSearchParams(formData).toString();
        const response = await fetch("/", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body
        });

        if (response.ok) {
          intakeForm.reset();
          if (snapshotBanner) snapshotBanner.classList.remove("is-visible");
          statusBox.className = "form-status is-success";
          statusBox.innerHTML =
            "<strong>Message received.</strong> Bradley reads every inquiry personally and will reply to your email within 1–2 business days. While you wait, you can <a href='/app' style='text-decoration:underline;font-weight:600;'>open the 6-Facet Life Compass app</a> to start mapping your week.";
        } else {
          throw new Error("Form submission failed");
        }
      } catch (_) {
        statusBox.className = "form-status is-error";
        statusBox.textContent =
          "Something went wrong sending the form. Please try again in a moment, or reach out via the Change Through Pain channels above.";
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalLabel;
      }
    });
  }
})();
