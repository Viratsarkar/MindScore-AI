(() => {
  "use strict";

  // -----------------------------------------------------------------
  // Config
  // -----------------------------------------------------------------
  // Empty string = same-origin relative requests (e.g. "/predict").
  // This works out of the box because the FastAPI backend serves this
  // frontend directly (see the StaticFiles mount in backend/main.py).
  // If you instead serve these files from a separate static host, set
  // this to your backend's full URL, e.g. "http://localhost:8000" or
  // "https://api.yourdomain.com".
  const API_URL = "http://127.0.0.1:8000";

  const TOP_COUNTRIES = [
    "India", "USA", "Canada", "Australia", "UK", "Germany", "Mexico", "Turkey", "France",
  ];

  const ALL_COUNTRIES = [
    ...TOP_COUNTRIES,
    "Argentina", "Bangladesh", "Belgium", "Brazil", "China", "Egypt", "Indonesia", "Ireland",
    "Italy", "Japan", "Kenya", "Malaysia", "Netherlands", "New Zealand", "Nigeria", "Pakistan",
    "Philippines", "Poland", "Portugal", "Russia", "Saudi Arabia", "Singapore", "South Africa",
    "South Korea", "Spain", "Sri Lanka", "Sweden", "Switzerland", "Thailand", "UAE", "Vietnam",
  ].sort((a, b) => a.localeCompare(b));

  // -----------------------------------------------------------------
  // Header: mobile nav + smooth scroll
  // -----------------------------------------------------------------
  const navToggle = document.getElementById("navToggle");
  const navMobile = document.getElementById("navMobile");
  navToggle.addEventListener("click", () => {
    const open = navMobile.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(open));
  });

  document.querySelectorAll("[data-scroll]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      const target = document.querySelector(el.getAttribute("data-scroll"));
      target?.scrollIntoView({ behavior: "smooth" });
      navMobile.classList.remove("open");
      navToggle.setAttribute("aria-expanded", "false");
    });
  });

  // -----------------------------------------------------------------
  // Breathing ring (signature visual) — reused for hero + result
  // -----------------------------------------------------------------
  function renderRing(container, { size = 220, value = null, decorative = false } = {}) {
    const stroke = 10;
    const radius = (size - stroke) / 2;
    const circumference = 2 * Math.PI * radius;
    const drawOffset = circumference * 0.22; // evocative trace, not a % of the score
    const gradId = "ringGrad" + Math.random().toString(36).slice(2, 8);

    container.classList.add("ring-wrap");
    container.style.width = size + "px";
    container.style.height = size + "px";
    const displayValue = value === null || value === undefined || value === "" ? "—" : value;
    container.innerHTML = `
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
        <circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke="#E3ECE7" stroke-width="${stroke}" />
        <circle class="ring-progress" cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none"
          stroke="url(#${gradId})" stroke-width="${stroke}" stroke-linecap="round"
          style="--circumference:${circumference}px; --ring-offset:${drawOffset}px" />
        <defs>
          <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#2B6E5E" />
            <stop offset="100%" stop-color="#4E7EA6" />
          </linearGradient>
        </defs>
      </svg>
      ${decorative ? "" : `<div class="ring-value"><span class="ring-score">${displayValue}</span><span class="ring-label">predicted score</span></div>`}
    `;
  }

  renderRing(document.getElementById("heroRing"), { size: 240, decorative: true });

  // -----------------------------------------------------------------
  // Country searchable dropdown
  // -----------------------------------------------------------------
  const countrySelect = document.getElementById("countrySelect");
  const countryToggle = document.getElementById("countryToggle");
  const countryLabel = document.getElementById("countryLabel");
  const countryPanel = document.getElementById("countryPanel");
  const countrySearch = document.getElementById("countrySearch");
  const countryList = document.getElementById("countryList");
  const countryHidden = document.getElementById("country");

  function renderCountryList(query) {
    const filtered = query
      ? ALL_COUNTRIES.filter((c) => c.toLowerCase().includes(query.toLowerCase()))
      : ALL_COUNTRIES;

    if (filtered.length === 0) {
      countryList.innerHTML = `<li class="country-empty">No matches — will be grouped as "Other"</li>`;
      return;
    }

    countryList.innerHTML = filtered
      .map(
        (c) => `<li><button type="button" data-country="${c}" class="${c === countryHidden.value ? "selected" : ""}">${c}</button></li>`
      )
      .join("");
  }
  renderCountryList("");

  countryToggle.addEventListener("click", () => {
    const isOpen = !countryPanel.hidden;
    countryPanel.hidden = isOpen;
    if (!isOpen) {
      countrySearch.value = "";
      renderCountryList("");
      countrySearch.focus();
    }
  });

  countrySearch.addEventListener("input", (e) => renderCountryList(e.target.value));

  countryList.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-country]");
    if (!btn) return;
    const value = btn.getAttribute("data-country");
    countryHidden.value = value;
    countryLabel.textContent = value;
    countryToggle.classList.add("has-value");
    countryPanel.hidden = true;
    validateSingleField("country");
  });

  document.addEventListener("click", (e) => {
    if (!countrySelect.contains(e.target)) countryPanel.hidden = true;
  });

  // -----------------------------------------------------------------
  // Validation
  // -----------------------------------------------------------------
  const RANGE_FIELDS = {
    age: { min: 10, max: 100, label: "Enter an age between 10 and 100." },
    study_Hours: { min: 0, max: 24, label: "Enter a value between 0 and 24." },
    avg_Daily_Usage_Hours: { min: 0, max: 24, label: "Enter a value between 0 and 24." },
    physical_Activity_Hours: { min: 0, max: 24, label: "Enter a value between 0 and 24." },
    sleep_Hours_Per_Night: { min: 0, max: 24, label: "Enter a value between 0 and 24." },
  };

  const REQUIRED_SELECTS = [
    "gender", "country", "academic_Level", "most_Used_Platform", "purpose_Of_Use", "stress_Level",
  ];

  function fieldValue(name) {
    if (name === "country") return countryHidden.value;
    return document.getElementById(name).value;
  }

  function validateSingleField(name) {
    const el = document.getElementById(name);
    const errEl = document.getElementById("err-" + name);
    const value = fieldValue(name);
    let message = "";

    if (name in RANGE_FIELDS) {
      const { min, max, label } = RANGE_FIELDS[name];
      const num = Number(value);
      if (value === "") message = "This field is required.";
      else if (Number.isNaN(num) || num < min || num > max) message = label;
    } else if (name === "daily_Unlocks") {
      const num = Number(value);
      if (value === "") message = "Daily unlocks are required.";
      else if (Number.isNaN(num) || num < 0 || !Number.isInteger(num)) message = "Enter a whole number, 0 or more.";
    } else if (REQUIRED_SELECTS.includes(name)) {
      if (!value) message = "This field is required.";
    }

    const targetInput = name === "country" ? countryToggle : el;
    targetInput.classList.toggle("has-error", Boolean(message));
    if (errEl) errEl.textContent = message;
    return message;
  }

  const ALL_FIELDS = [
    "age", "gender", "country", "academic_Level", "study_Hours",
    "most_Used_Platform", "purpose_Of_Use", "avg_Daily_Usage_Hours", "daily_Unlocks",
    "physical_Activity_Hours", "sleep_Hours_Per_Night", "stress_Level",
  ];

  function validateAll() {
    let firstInvalid = null;
    ALL_FIELDS.forEach((name) => {
      const msg = validateSingleField(name);
      if (msg && !firstInvalid) firstInvalid = name;
    });
    return firstInvalid;
  }

  ALL_FIELDS.filter((n) => n !== "country").forEach((name) => {
    const el = document.getElementById(name);
    el.addEventListener("blur", () => validateSingleField(name));
    el.addEventListener("input", () => {
      if (el.classList.contains("has-error")) validateSingleField(name);
    });
  });

  // -----------------------------------------------------------------
  // Submit → POST /predict
  // -----------------------------------------------------------------
  const form = document.getElementById("assessmentForm");
  const submitBtn = document.getElementById("submitBtn");
  const submitLabel = document.getElementById("submitLabel");
  const apiError = document.getElementById("apiError");
  const apiErrorText = document.getElementById("apiErrorText");
  const resultView = document.getElementById("resultView");
  const resultRing = document.getElementById("resultRing");

  let submitting = false;

  function buildPayload() {
    return {
      age: Number(fieldValue("age")),
      gender: fieldValue("gender"),
      country: fieldValue("country"),
      academic_Level: fieldValue("academic_Level"),
      most_Used_Platform: fieldValue("most_Used_Platform"),
      purpose_Of_Use: fieldValue("purpose_Of_Use"),
      avg_Daily_Usage_Hours: Number(fieldValue("avg_Daily_Usage_Hours")),
      daily_Unlocks: Number(fieldValue("daily_Unlocks")),
      study_Hours: Number(fieldValue("study_Hours")),
      physical_Activity_Hours: Number(fieldValue("physical_Activity_Hours")),
      sleep_Hours_Per_Night: Number(fieldValue("sleep_Hours_Per_Night")),
      stress_Level: fieldValue("stress_Level"),
    };
  }

  function showApiError(message) {
    apiErrorText.textContent = message;
    apiError.hidden = false;
  }
  function hideApiError() {
    apiError.hidden = true;
  }

  function setSubmitting(isSubmitting) {
    submitting = isSubmitting;
    submitBtn.disabled = isSubmitting;
    submitLabel.innerHTML = isSubmitting
      ? `<span class="spinner"></span> Analyzing your information...`
      : "Predict Mental Health Score";
  }

  async function predict(payload) {
    let response;
    try {
      response = await fetch(`${API_URL}/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } catch {
      throw new Error("Unable to connect to the prediction server. Please make sure the FastAPI backend is running.");
    }

    if (response.status === 422 || response.status === 400) {
      throw new Error("Please check your inputs and try again.");
    }
    if (!response.ok) {
      throw new Error("Something went wrong while generating your prediction. Please try again.");
    }
    try {
      return await response.json();
    } catch {
      throw new Error("Something went wrong while generating your prediction. Please try again.");
    }
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (submitting) return; // prevent duplicate submissions

    const firstInvalid = validateAll();
    if (firstInvalid) {
      const el = firstInvalid === "country" ? countryToggle : document.getElementById(firstInvalid);
      el.focus();
      return;
    }

    hideApiError();
    setSubmitting(true);
    try {
      const data = await predict(buildPayload());
      showResult(data.predicted_mental_helath_score);
    } catch (err) {
      showApiError(err.message);
    } finally {
      setSubmitting(false);
    }
  });

  // -----------------------------------------------------------------
  // Result view
  // -----------------------------------------------------------------
  let lastScore = null;

  function showResult(score) {
    lastScore = score;
    renderRing(resultRing, { size: 220, value: score });
    form.hidden = true;
    resultView.hidden = false;
    resultView.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function backToForm() {
    resultView.hidden = true;
    form.hidden = false;
  }

  document.getElementById("btnBack").addEventListener("click", backToForm);

  document.getElementById("btnRetake").addEventListener("click", () => {
    form.reset();
    countryHidden.value = "";
    countryLabel.textContent = "Select your country";
    countryToggle.classList.remove("has-value");
    ALL_FIELDS.forEach((name) => {
      const errEl = document.getElementById("err-" + name);
      if (errEl) errEl.textContent = "";
      const el = name === "country" ? countryToggle : document.getElementById(name);
      el.classList.remove("has-error");
    });
    hideApiError();
    backToForm();
  });

  document.getElementById("btnDownload").addEventListener("click", () => {
    const text = [
      "MindScore AI — Assessment Result",
      `Predicted Score: ${lastScore}`,
      "",
      "This is a machine-learning prediction based on the information provided.",
      "It is not a medical diagnosis.",
      `Generated: ${new Date().toLocaleString()}`,
    ].join("\n");
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "mindscore-result.txt";
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById("btnShare").addEventListener("click", async () => {
    const shareText = `My MindScore AI predicted score: ${lastScore}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "MindScore AI Result", text: shareText });
      } catch {
        /* user cancelled — no-op */
      }
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(shareText);
    }
  });

  // -----------------------------------------------------------------
  // Misc
  // -----------------------------------------------------------------
  document.getElementById("footerYear").textContent =
    `© ${new Date().getFullYear()} MindScore AI. For educational and informational purposes only — not a substitute for professional care.`;
})();
