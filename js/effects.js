window.FX = (() => {
  const { $, $$ } = UI, root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  let ticking = false;
  const onScroll = () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      const h = root.scrollHeight - innerHeight, p = h > 0 ? Math.min(scrollY / h, 1) : 0;
      $("#progress").style.transform = `scaleX(${p})`;
      const t = $("#totop"); t.classList.toggle("show", scrollY > 500); t.style.setProperty("--p", p.toFixed(3));
      $("#nav").classList.toggle("scrolled", scrollY > 12);
      ticking = false;
    });
  };
  addEventListener("scroll", onScroll, { passive: true });

  let tt;
  const toast = (msg) => { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("show"), 2200); };

  const tz = (SITE.clock && SITE.clock.timezone) || "Asia/Jakarta";
  const tf = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: tz });
  const df = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "short", year: "numeric", timeZone: tz });
  const hf = new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: tz });
  const tick = () => {
    const d = new Date(), t = tf.format(d), ph = (+hf.format(d) % 24) >= 6 && (+hf.format(d) % 24) < 18 ? "day" : "night";
    $$("[data-clock]").forEach((el) => {
      const a = $("time", el); if (a && a.textContent !== t) a.textContent = t;
      el.dataset.phase = ph;
      const dt = $("[data-clock-date]", el); if (dt) dt.textContent = df.format(d);
    });
  };
  setInterval(tick, 5000);

  const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { threshold: .12, rootMargin: "0px 0px -5% 0px" }) : null;

  if (!reduced && matchMedia("(pointer:fine)").matches) {
    let cursorFrame = 0;
    addEventListener("pointermove", (e) => {
      if (cursorFrame) return;
      cursorFrame = requestAnimationFrame(() => {
        root.style.setProperty("--mx", e.clientX + "px");
        root.style.setProperty("--my", e.clientY + "px");
        cursorFrame = 0;
      });
    }, { passive: true });

    document.addEventListener("pointerdown", (e) => {
      const target = e.target.closest(".btn,.icon-btn");
      if (!target) return;
      const r = target.getBoundingClientRect();
      const ripple = document.createElement("i");
      ripple.className = "ripple";
      ripple.style.left = e.clientX - r.left + "px";
      ripple.style.top = e.clientY - r.top + "px";
      target.appendChild(ripple);
      setTimeout(() => ripple.remove(), 700);
    });
  }

  const bind = (c) => {
    $$("[data-split]", c).forEach((el) => {
      if (el.dataset.splitBound) return;
      el.dataset.splitBound = "true";
      const words = el.textContent.trim().split(/\s+/).filter(Boolean);
      el.setAttribute("aria-label", words.join(" "));
      el.innerHTML = words.map((word, i) => `<span class="w" style="--i:${i}"><span>${UI.esc(word)}</span></span>`).join(" ");
    });

    $$("[data-typer]", c).forEach((el) => {
      if (el.dataset.typerBound) return;
      el.dataset.typerBound = "true";
      let parsed;
      try { parsed = JSON.parse(el.dataset.typer); } catch { parsed = []; }
      const roles = Array.isArray(parsed) ? parsed.filter((role) => typeof role === "string" && role) : [];
      if (!roles.length) return;
      if (reduced) { el.textContent = roles[0]; return; }

      let role = 0, index = roles[0].length, deleting = true;
      el.textContent = roles[0];
      const loop = () => {
        if (!el.isConnected) return;
        const text = roles[role];
        if (deleting) {
          index--;
          el.textContent = text.slice(0, index);
          if (index <= 0) {
            deleting = false;
            role = (role + 1) % roles.length;
            setTimeout(loop, 350);
            return;
          }
          setTimeout(loop, 38);
        } else {
          const next = roles[role];
          index++;
          el.textContent = next.slice(0, index);
          if (index >= next.length) {
            deleting = true;
            setTimeout(loop, 1800);
          } else {
            setTimeout(loop, 72);
          }
        }
      };
      setTimeout(loop, 1800);
    });

    $$("[data-count]", c).forEach((el) => {
      if (el.dataset.countBound) return;
      el.dataset.countBound = "true";
      const target = Math.max(0, parseInt(el.dataset.count, 10) || 0);
      el.textContent = "0";
      if (reduced) { el.textContent = String(target); return; }
      const start = performance.now(), duration = 900;
      const step = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = String(Math.round(target * eased));
        if (progress < 1) requestAnimationFrame(step);
      };
      setTimeout(() => requestAnimationFrame(step), 180);
    });
    $$("[data-stagger]", c).forEach((p) => [...p.children].forEach((ch, i) => { if (!ch.hasAttribute("data-reveal")) ch.setAttribute("data-reveal", ""); ch.style.setProperty("--d", i * 60 + "ms"); }));
    $$("[data-reveal],[data-draw]", c).forEach((el) => (io ? io.observe(el) : el.classList.add("in")));

    if (!reduced && matchMedia("(pointer:fine)").matches) {
      $$("[data-tilt]", c).forEach((el) => {
        if (el.dataset.tiltBound) return;
        el.dataset.tiltBound = "true";
        el.addEventListener("pointermove", (e) => {
          const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
          el.style.setProperty("--rx", ((.5 - y) * 7).toFixed(2) + "deg");
          el.style.setProperty("--ry", ((x - .5) * 7).toFixed(2) + "deg");
          el.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
          el.style.setProperty("--my", (y * 100).toFixed(1) + "%");
        });
        el.addEventListener("pointerleave", () => {
          el.style.setProperty("--rx", "0deg");
          el.style.setProperty("--ry", "0deg");
          el.style.setProperty("--mx", "50%");
          el.style.setProperty("--my", "50%");
        });
      });
      $$("[data-magnetic]", c).forEach((el) => {
        if (el.dataset.magneticBound) return;
        el.dataset.magneticBound = "true";
        el.addEventListener("pointermove", (e) => {
          const r = el.getBoundingClientRect();
          const x = e.clientX - (r.left + r.width / 2);
          const y = e.clientY - (r.top + r.height / 2);
          el.style.setProperty("--tx", (x * .12).toFixed(1) + "px");
          el.style.setProperty("--ty", (y * .12).toFixed(1) + "px");
        });
        el.addEventListener("pointerleave", () => {
          el.style.setProperty("--tx", "0px");
          el.style.setProperty("--ty", "0px");
        });
      });
    }
    $$(".avatar img", c).forEach((im) => im.addEventListener("error", () => im.remove()));
    tick();
  };

  const refreshColors = () => {};
  onScroll();
  return { bind, toast, refreshColors, reduced, tick };
})(); 
