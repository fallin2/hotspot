/* ============================================================
   Hotspot — landing page interactions
   ============================================================ */
(() => {
  "use strict";

  /* ---------- Header scroll state ---------- */
  const header = document.querySelector(".site-header");
  const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 12);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- Mobile nav ---------- */
  const navToggle = document.getElementById("nav-toggle");
  const mainNav = document.getElementById("main-nav");
  const closeNav = () => {
    mainNav.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
  };
  navToggle.addEventListener("click", () => {
    const open = mainNav.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(open));
  });
  mainNav.querySelectorAll("a").forEach((a) => a.addEventListener("click", closeNav));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeNav(); });

  /* ---------- Reveal on scroll ---------- */
  const revealEls = document.querySelectorAll(".reveal");
  const dash = document.querySelector(".dash");
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("in-view");
        if (entry.target === dash) dash.classList.add("in-view");
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  revealEls.forEach((el) => io.observe(el));

  /* ---------- Animated counters ---------- */
  const animateCount = (el) => {
    const target = parseInt(el.dataset.count, 10);
    if (!Number.isFinite(target)) return;
    const duration = 1400;
    const start = performance.now();
    const fmt = new Intl.NumberFormat("en-US");
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt.format(Math.round(target * eased));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const counterIO = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        animateCount(entry.target);
        counterIO.unobserve(entry.target);
      }
    });
  }, { threshold: 0.4 });
  document.querySelectorAll("[data-count]").forEach((el) => counterIO.observe(el));

  /* ---------- Pricing toggle ---------- */
  const toggleBtns = document.querySelectorAll(".toggle-btn");
  toggleBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      toggleBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const period = btn.dataset.period;
      document.querySelectorAll(".price .amount[data-monthly]").forEach((amount) => {
        amount.textContent = amount.dataset[period];
      });
    });
  });

  /* ---------- Lead form (front-end only) ---------- */
  const form = document.getElementById("lead-form");
  const note = document.getElementById("form-note");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = form.querySelector('[name="name"]').value.trim();
    const phone = form.querySelector('[name="phone"]').value.trim();
    if (!name || phone.replace(/\D/g, "").length < 7) {
      note.textContent = "Please add your name and a valid phone number.";
      note.classList.remove("success");
      return;
    }
    note.textContent = `You're in, ${name.split(" ")[0]}! Your free account link is on its way to ${phone}.`;
    note.classList.add("success");
    form.querySelector("button").innerHTML = 'Account requested ✓';
    form.querySelector("button").disabled = true;
  });

  /* ---------- Footer year ---------- */
  document.getElementById("year").textContent = new Date().getFullYear();

  /* ============================================================
     USSD simulator — a small state machine rendered into the phone
     ============================================================ */
  const screen = document.getElementById("ussd-screen");

  const BUNDLES = [
    { id: "1h", name: "1 Hour", price: 2, note: "Unlimited data" },
    { id: "1d", name: "1 Day", price: 10, note: "Most popular" },
    { id: "7d", name: "7 Days", price: 45, note: "Unlimited data" },
    { id: "30d", name: "30 Days", price: 150, note: "Best value" },
  ];
  const RENEWALS = [
    { id: "bb1", name: "Home 10 Mbps · 1 month", price: 250, note: "PPPoE" },
    { id: "bb2", name: "Home 20 Mbps · 1 month", price: 400, note: "PPPoE" },
    { id: "bb3", name: "Biz 50 Mbps · 1 month", price: 900, note: "PPPoE" },
  ];
  const randomVoucher = () =>
    Array.from({ length: 3 }, () =>
      String(Math.floor(1000 + Math.random() * 9000))
    ).join("-");

  const screenHeader = (title, sub) => `
    <h4>${title}</h4>
    ${sub ? `<p class="ussd-sub">${sub}</p>` : ""}`;

  const renderIdle = () => {
    screen.innerHTML = `
      <div class="ussd-idle">
        <p class="ussd-carrier">MTN · 4G &nbsp;•&nbsp; ${new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</p>
        <div class="ussd-dialer">
          <p class="ussd-hint">Dial your USSD code</p>
          <p class="ussd-code">*203*333#</p>
          <button class="btn btn-primary btn-block" id="ussd-dial">Dial <svg class="icon"><use href="#i-phone"/></svg></button>
        </div>
        <p class="ussd-foot">Interactive demo · works without internet</p>
      </div>`;
    document.getElementById("ussd-dial").addEventListener("click", renderMenu);
  };

  const backButton = (label, target) =>
    `<button class="ussd-back" data-back="${target}">← ${label}</button>`;

  const renderMenu = () => {
    const options = [
      ["Buy a Wi-Fi bundle", "bundles"],
      ["Check my balance", "balance"],
      ["Renew broadband", "renewals"],
      ["My login credentials", "credentials"],
      ["Usage & balance", "usage"],
    ];
    screen.innerHTML = `
      <div class="ussd-menu">
        ${screenHeader("Welcome back.", "Riverside WiFi · *203*333#")}
        <ol>
          ${options.map(([label, key], i) => `
            <li><button class="ussd-option" data-go="${key}"><b>${i + 1}.</b> ${label}</button></li>`).join("")}
        </ol>
        ${backButton("Exit", "idle")}
      </div>`;
    wire();
  };

  const renderPackages = (kind, items, backTo) => {
    screen.innerHTML = `
      <div class="ussd-menu">
        ${screenHeader(kind === "bundles" ? "Wi-Fi bundles" : "Renew broadband", "Select a package")}
        <ol>
          ${items.map((item, i) => `
            <li><button class="ussd-option" data-buy="${item.id}" data-kind="${kind}">
              <b>${i + 1}.</b> ${item.name}
              <small>GHS ${item.price}</small>
            </button></li>`).join("")}
        </ol>
        ${backButton("Menu", backTo)}
      </div>`;
    wire();
  };

  const renderMoMo = (item, kind, backTo) => {
    screen.innerHTML = `
      <div class="ussd-momo">
        ${screenHeader("Confirm payment", "MTN Mobile Money")}
        <div class="momo-box">
          <p>${kind === "bundles" ? "Wi-Fi bundle" : "Broadband renewal"} · ${item.name}</p>
          <p class="momo-amount">GHS ${item.price}.00</p>
          <p style="margin-top:8px">A payment prompt has been sent to 024 555 0189. Approve it on your phone to continue.</p>
        </div>
        <div class="ussd-actions">
          <button class="btn btn-primary btn-block" id="momo-approve">Approve payment</button>
          <button class="btn btn-ghost btn-block" data-back="${backTo}">Cancel</button>
        </div>
      </div>`;
    wire();
    document.getElementById("momo-approve").addEventListener("click", () => {
      screen.innerHTML = `
        <div class="ussd-success">
          <div class="spinner" aria-label="Processing payment"></div>
          <p style="margin-top:16px">Processing payment…</p>
        </div>`;
      setTimeout(() => renderSuccess(item, kind), 1300);
    });
  };

  const renderSuccess = (item, kind) => {
    const voucher = randomVoucher();
    screen.innerHTML = `
      <div class="ussd-success">
        <div class="success-ring"><svg class="icon"><use href="#i-check"/></svg></div>
        <h4>Payment received</h4>
        <p>GHS ${item.price}.00 paid via MTN MoMo</p>
        <div class="ussd-voucher">${voucher}</div>
        <p>${kind === "bundles"
          ? "Your bundle is active. Connect to the Wi-Fi and enter this voucher — or scan the QR on your receipt."
          : "Your broadband subscription is renewed. Service continues without interruption."}</p>
        <div class="ussd-actions" style="width:100%">
          <button class="btn btn-primary btn-block" data-back="menu">Back to menu</button>
          <button class="btn btn-ghost btn-block" data-back="idle">End session</button>
        </div>
      </div>`;
    wire();
  };

  const infoScreens = {
    balance: () => `
      <div class="ussd-success">
        <div class="success-ring"><svg class="icon"><use href="#i-chart"/></svg></div>
        <h4>Your balance</h4>
        <p style="margin-bottom:14px">Account · 024 555 0189</p>
        <div class="momo-box" style="width:100%;background:rgba(45,212,191,.08);border-color:rgba(45,212,191,.3)">
          <p style="color:var(--muted)">Data remaining</p>
          <p class="momo-amount" style="color:var(--teal)">4.2 GB <span style="font-size:.8rem;color:var(--muted)">/ 10 GB</span></p>
          <p style="margin-top:8px">Expires in 6 days · 1 Day bundle</p>
        </div>
        <div class="ussd-actions" style="width:100%">
          <button class="btn btn-primary btn-block" data-back="menu">Back to menu</button>
          <button class="btn btn-ghost btn-block" data-back="idle">End session</button>
        </div>
      </div>`,
    credentials: () => `
      <div class="ussd-success">
        <div class="success-ring"><svg class="icon"><use href="#i-users"/></svg></div>
        <h4>Login credentials</h4>
        <p style="margin-bottom:14px">Sent to your phone by SMS</p>
        <div class="momo-box" style="width:100%">
          <p>Username</p>
          <p style="font-family:ui-monospace,monospace;color:var(--text);font-size:.9rem">kwame.o</p>
          <p style="margin-top:8px">Password</p>
          <p style="font-family:ui-monospace,monospace;color:var(--text);font-size:.9rem;letter-spacing:.2em">••••••••</p>
        </div>
        <p>New credentials were sent to 024 555 0189. They expire in 10 minutes.</p>
        <div class="ussd-actions" style="width:100%">
          <button class="btn btn-primary btn-block" data-back="menu">Back to menu</button>
          <button class="btn btn-ghost btn-block" data-back="idle">End session</button>
        </div>
      </div>`,
    usage: () => `
      <div class="ussd-menu">
        ${screenHeader("Usage & sessions", "Last 7 days")}
        <ol>
          <li><button class="ussd-option" style="cursor:default"><b>Today</b> 1.2 GB used <small>2 sessions</small></button></li>
          <li><button class="ussd-option" style="cursor:default"><b>Yesterday</b> 860 MB used <small>1 session</small></button></li>
          <li><button class="ussd-option" style="cursor:default"><b>2 days ago</b> 1.8 GB used <small>3 sessions</small></button></li>
        </ol>
        ${backButton("Menu", "menu")}
      </div>`,
  };

  /* Delegate clicks inside the phone screen */
  const wire = () => {
    screen.querySelectorAll("[data-go]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const key = btn.dataset.go;
        if (key === "bundles") renderPackages("bundles", BUNDLES, "menu");
        else if (key === "renewals") renderPackages("renewals", RENEWALS, "menu");
        else if (infoScreens[key]) { screen.innerHTML = infoScreens[key](); wire(); }
      })
    );
    screen.querySelectorAll("[data-buy]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const kind = btn.dataset.kind;
        const items = kind === "bundles" ? BUNDLES : RENEWALS;
        const item = items.find((i) => i.id === btn.dataset.buy);
        renderMoMo(item, kind, kind === "bundles" ? "bundles" : "renewals");
      })
    );
    screen.querySelectorAll("[data-back]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const target = btn.dataset.back;
        if (target === "idle") renderIdle();
        else if (target === "menu") renderMenu();
        else if (target === "bundles") renderPackages("bundles", BUNDLES, "menu");
        else if (target === "renewals") renderPackages("renewals", RENEWALS, "menu");
      })
    );
  };

  renderIdle();
})();
