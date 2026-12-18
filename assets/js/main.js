/* Blackwell Landscaping v2 - shared interactive features
   - Mobile navigation drawer and desktop dropdowns
   - Scroll-reveal transitions (IntersectionObserver, reduced-motion aware)
   - Touch-friendly Before & After sliders
   - Interactive Surrey/Hampshire coverage map with fade/swap panel
   - Filterable projects gallery
   - Prototype quote & commercial grounds forms */
(function () {
  "use strict";
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 1. Mobile navigation drawer
  var menuBtn = document.querySelector("[data-menu-open]");
  var drawer = document.querySelector("[data-mobile-drawer]");
  var closeBtn = document.querySelector("[data-menu-close]");
  function setDrawer(open) {
    if (!drawer) return;
    drawer.classList.toggle("is-open", open);
    drawer.setAttribute("aria-hidden", String(!open));
    if (menuBtn) menuBtn.setAttribute("aria-expanded", String(open));
    document.body.style.overflow = open ? "hidden" : "";
    if (open && closeBtn) closeBtn.focus();
    if (!open && menuBtn) menuBtn.focus();
  }
  if (menuBtn && drawer) {
    menuBtn.addEventListener("click", function () { setDrawer(true); });
    if (closeBtn) closeBtn.addEventListener("click", function () { setDrawer(false); });
    drawer.addEventListener("click", function (e) { if (e.target === drawer) setDrawer(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && drawer.classList.contains("is-open")) setDrawer(false);
    });
  }

  // 2. Desktop dropdowns (click / touch)
  document.querySelectorAll(".dd > button").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var parent = btn.parentElement;
      var open = !parent.classList.contains("is-open");
      document.querySelectorAll(".dd.is-open").forEach(function (d) {
        d.classList.remove("is-open");
        d.querySelector("button").setAttribute("aria-expanded", "false");
      });
      parent.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", String(open));
    });
  });
  document.addEventListener("click", function (e) {
    if (!e.target.closest(".dd")) {
      document.querySelectorAll(".dd.is-open").forEach(function (d) {
        d.classList.remove("is-open");
        d.querySelector("button").setAttribute("aria-expanded", "false");
      });
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    document.querySelectorAll(".dd.is-open").forEach(function (d) {
      d.classList.remove("is-open");
      var b = d.querySelector("button");
      b.setAttribute("aria-expanded", "false");
      b.focus();
    });
  });

  // 3. Scroll reveal with staggered groups
  var revealed = document.querySelectorAll(".rv");
  function showAll() { revealed.forEach(function (el) { el.classList.add("is-in"); }); }
  document.querySelectorAll("[data-stagger]").forEach(function (group) {
    var step = parseInt(group.getAttribute("data-stagger"), 10) || 75;
    var kids = group.querySelectorAll(":scope > .rv");
    kids.forEach(function (k, i) { k.style.setProperty("--d", Math.min(i, 7) * step + "ms"); });
  });
  if (!("IntersectionObserver" in window) || reduceMotion) {
    showAll();
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting || en.boundingClientRect.top < 0) {
          en.target.classList.add("is-in");
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px 12% 0px" });
    revealed.forEach(function (el) {
      // anything already in or above the viewport is shown straight away
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 1.05) { el.classList.add("is-in"); }
      else { io.observe(el); }
    });
    // safety net: fast scroll / anchor jumps / bfcache never leave content hidden
    var sweep = function () {
      revealed.forEach(function (el) {
        if (el.classList.contains("is-in")) return;
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0 || r.bottom <= 0) { el.classList.add("is-in"); io.unobserve(el); }
      });
    };
    var ticking = false;
    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { sweep(); ticking = false; });
    }, { passive: true });
    window.addEventListener("pageshow", sweep);
    window.addEventListener("load", sweep);
  }

  // 4. Before & After sliders
  document.querySelectorAll("[data-ba]").forEach(function (slider) {
    var range = slider.querySelector(".range");
    var initial = parseFloat(slider.getAttribute("data-initial") || "50");
    function setPos(pct) {
      var clamped = Math.max(4, Math.min(96, pct));
      slider.style.setProperty("--pos", clamped.toFixed(1) + "%");
      if (range && document.activeElement !== range) range.value = String(Math.round(clamped));
      else if (range && range.value === "") range.value = String(Math.round(clamped));
    }
    slider.style.setProperty("--pos", initial + "%");
    if (range) {
      range.value = String(initial);
      range.addEventListener("input", function () {
        var v = Math.max(4, Math.min(96, parseFloat(range.value)));
        slider.style.setProperty("--pos", v.toFixed(1) + "%");
      });
    }
    function fromX(clientX) {
      var rect = slider.getBoundingClientRect();
      if (!rect.width) return;
      setPos(((clientX - rect.left) / rect.width) * 100);
    }
    var dragging = false;
    slider.addEventListener("pointerdown", function (e) {
      dragging = true;
      slider.classList.add("is-drag");
      fromX(e.clientX);
      try { slider.setPointerCapture(e.pointerId); } catch (_) {}
    });
    slider.addEventListener("pointermove", function (e) { if (dragging) fromX(e.clientX); });
    function end() { dragging = false; slider.classList.remove("is-drag"); }
    slider.addEventListener("pointerup", end);
    slider.addEventListener("pointercancel", end);
    slider.addEventListener("lostpointercapture", end);
  });

  // 5. Coverage map
  var IMG = {
    grayshott: ["village-hedge-crew-black-branded-polos", "A regular hedge round in a Grayshott village garden"],
    churt: ["team-commercial-mower-black-branded-polos", "Commercial mowing across a large lawn near Churt"],
    "beacon-hill": ["landscaping-crew-black-branded-polos", "Indian sandstone being laid by hand near Beacon Hill"],
    hindhead: ["team-leaf-blower-black-branded-jackets", "Autumn leaf clearance on a wooded Hindhead drive"],
    haslemere: ["ba-hero-after", "A full back garden transformation in Haslemere"],
    liphook: ["team-pressure-washer-black-branded-jacket", "Sandstone patio pressure washing in Liphook"],
    headley: ["ba-clearance-after", "A cleared and raked plot on the Headley border"],
    bramshott: ["ba-patio-after", "A restored sandstone patio near Bramshott"],
    fernhurst: ["service-commercial-grounds", "Country grounds care towards Fernhurst"],
    frensham: ["fleet-hilux", "Our branded Hilux on the lanes around Frensham"],
    thursley: ["ba-hedge-after", "A crisply trimmed boundary hedge near Thursley"]
  };
  var AREAS = {
    grayshott: { name: "Grayshott", county: "Hampshire and Surrey border, our home patch", note: "Based right here on the Hampshire and Surrey border. Fast visits for written quotes, regular mowing rounds, hedge cuts and full landscaping.", jobs: ["Fortnightly lawn mowing, edging and border care", "Indian sandstone patios, sleeper beds and closeboard fencing", "Autumn leaf clearance and patio pressure washing"], href: "areas/grayshott-churt-beacon-hill/" },
    hindhead: { name: "Hindhead", county: "Surrey, on the A3 by the Devil's Punch Bowl", note: "Plenty of mature woodland plots, sandy heathland soil and sloping gardens around Hindhead. We bring proper commercial kit to handle heavy leaf fall and big hedges.", jobs: ["Woodland leaf clearance and overgrown plot recovery", "Sloping garden terracing, steps and sleeper retaining walls", "Tall conifer and laurel hedge trimming"], href: "areas/haslemere-hindhead/" },
    haslemere: { name: "Haslemere", county: "Surrey", note: "Regular weekly and fortnightly domestic rounds across Haslemere, plus full garden redesigns and residential block grounds maintenance.", jobs: ["Complete back garden transformations and new turfing", "Regular garden upkeep for busy households", "Residential management and school grounds care"], href: "areas/haslemere-hindhead/" },
    liphook: { name: "Liphook", county: "Hampshire, on the A3 corridor", note: "Easy access straight down the A3 into Liphook and nearby Bramshott. Small tidy-ups and large landscaping projects equally welcome.", jobs: ["Driveway and sandstone patio pressure washing", "Full bramble and scrub clearance with licensed green waste removal", "Fencing, turfing and regular lawn care"], href: "areas/liphook-hampshire-borders/" },
    churt: { name: "Churt", county: "Surrey, on the A287 towards Frensham", note: "Larger rural plots, paddocks and family gardens around Churt. Our commercial wide-deck mowers keep big lawns striped and spotless.", jobs: ["Large lawn mowing and commercial estate upkeep", "Long boundary hedge cutting and strimming", "Overgrown paddock edge and scrub clearance"], href: "areas/grayshott-churt-beacon-hill/" },
    "beacon-hill": { name: "Beacon Hill", county: "Surrey, just north of Hindhead", note: "Just minutes from our base. Neighbours call us for everything from a single afternoon hedge trim to a brand new patio and lawn.", jobs: ["One-off garden tidy-ups before house sales or family events", "New sandstone patios and feather-edge timber fencing", "Regular lawn mowing and border maintenance"], href: "areas/grayshott-churt-beacon-hill/" },
    headley: { name: "Headley & Headley Down", county: "Hampshire border", note: "Covered on our Liphook and Hampshire borders round for both domestic gardens and heavy scrub clearance.", jobs: ["Overgrown garden and bramble clearance", "Tree-lined driveway leaf blowing and tidy-ups", "Fencing, turfing and regular mowing"], href: "areas/liphook-hampshire-borders/" },
    bramshott: { name: "Bramshott", county: "Hampshire", note: "Right next to Liphook on the A3. Regular domestic maintenance, hedge cutting and patio restoration.", jobs: ["Patio and path commercial pressure washing", "Fortnightly lawn care and edging", "Full landscaping and planting beds"], href: "areas/liphook-hampshire-borders/" },
    fernhurst: { name: "Fernhurst", county: "West Sussex and Surrey border", note: "Just south of Haslemere along the A286. We look after village cottages, country gardens and club grounds.", jobs: ["Country garden maintenance and striped lawns", "Commercial and sports club grounds care", "Hedge cutting and green waste removal"], href: "areas/liphook-hampshire-borders/" },
    frensham: { name: "Frensham", county: "Surrey", note: "Sandy heathland gardens and larger plots just beyond Churt. Regular mowing, hedge shaping and landscaping.", jobs: ["Large lawn mowing with commercial wide-deck mowers", "Natural sandstone patios and oak sleeper beds", "Seasonal leaf and scrub clearance"], href: "areas/grayshott-churt-beacon-hill/" },
    thursley: { name: "Thursley", county: "Surrey", note: "Covered alongside Hindhead and Haslemere for country garden maintenance, hedge cutting and sensitive clearance work.", jobs: ["Country garden upkeep and border care", "Wildlife-aware hedge and scrub management", "Driveway cleaning and leaf clearance"], href: "areas/haslemere-hindhead/" }
  };
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }

  document.querySelectorAll("[data-coverage-map]").forEach(function (wrap) {
    var root = wrap.getAttribute("data-root") || "./";
    var imgRoot = wrap.getAttribute("data-img") || "assets/img/";
    var pins = wrap.querySelectorAll("[data-area-id]");
    var panel = wrap.querySelector("[data-map-panel]");
    var swap = wrap.querySelector("[data-map-swap]");
    var photo = wrap.querySelector("[data-map-photo]");
    var photoImg = photo ? photo.querySelector("img") : null;
    var photoLab = photo ? photo.querySelector("[data-map-photo-label]") : null;
    var current = null;

    function fill(id) {
      var d = AREAS[id] || AREAS.grayshott;
      var q = function (sel) { return wrap.querySelector(sel); };
      if (q("[data-map-town]")) q("[data-map-town]").textContent = d.name;
      if (q("[data-map-county]")) q("[data-map-county]").textContent = d.county;
      if (q("[data-map-note]")) q("[data-map-note]").textContent = d.note;
      if (q("[data-map-jobs]")) q("[data-map-jobs]").innerHTML = d.jobs.map(function (j) { return "<li>" + esc(j) + "</li>"; }).join("");
      var link = q("[data-map-link]");
      if (link) { link.setAttribute("href", root + d.href); link.textContent = "View " + d.name + " area page"; }
      if (photoImg && IMG[id]) {
        photoImg.src = imgRoot + IMG[id][0] + ".webp";
        photoImg.alt = IMG[id][1];
        if (photoLab) photoLab.textContent = IMG[id][1];
      }
    }

    function selectArea(id, animate) {
      if (id === current) return;
      current = id;
      pins.forEach(function (el) {
        var match = el.getAttribute("data-area-id") === id;
        el.classList.toggle("is-active", match);
        if (el.tagName.toLowerCase() === "button") el.setAttribute("aria-pressed", String(match));
      });
      if (!animate || reduceMotion) { fill(id); return; }
      if (panel) panel.classList.add("is-swapping");
      if (photoImg) { photoImg.style.opacity = "0"; photoImg.style.transform = "scale(1.04)"; }
      if (photoLab) photoLab.style.opacity = "0";
      window.setTimeout(function () {
        fill(id);
        if (panel) panel.classList.remove("is-swapping");
        if (swap) { swap.classList.remove("is-in"); void swap.offsetWidth; swap.classList.add("is-in"); }
        if (photoImg) { photoImg.style.opacity = "1"; photoImg.style.transform = "none"; }
        if (photoLab) photoLab.style.opacity = "1";
      }, 200);
    }

    pins.forEach(function (el) {
      el.addEventListener("click", function () { selectArea(el.getAttribute("data-area-id"), true); });
      el.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selectArea(el.getAttribute("data-area-id"), true); }
      });
    });
    selectArea(wrap.getAttribute("data-default-area") || "grayshott", false);
  });

  // 6. Projects gallery filters
  document.querySelectorAll("[data-gallery]").forEach(function (root) {
    var buttons = root.querySelectorAll("[data-filter]");
    var items = root.querySelectorAll("[data-category]");
    var countEl = root.querySelector("[data-gallery-count]");
    function apply(cat) {
      var visible = 0;
      items.forEach(function (item) {
        var cats = (item.getAttribute("data-category") || "").split(" ");
        var show = cat === "all" || cats.indexOf(cat) !== -1;
        item.classList.toggle("is-hidden", !show);
        if (show) {
          visible++;
          if (!reduceMotion) { item.classList.remove("is-entering"); void item.offsetWidth; item.classList.add("is-entering"); }
          item.querySelectorAll(".rv").forEach(function (r) { r.classList.add("is-in"); });
        }
      });
      buttons.forEach(function (b) {
        var on = b.getAttribute("data-filter") === cat;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", String(on));
      });
      if (countEl) countEl.textContent = "Showing " + visible + " example " + (visible === 1 ? "project" : "projects");
    }
    buttons.forEach(function (b) { b.addEventListener("click", function () { apply(b.getAttribute("data-filter")); }); });
    apply("all");
  });

  // 7. Prototype forms
  document.querySelectorAll("[data-proto-form]").forEach(function (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var val = function (n, fb) { var el = form.querySelector("[name='" + n + "']"); return (el && el.value) || fb; };
      var name = val("name", "there"), area = val("area", "your area"), service = val("service", "your enquiry");
      var fb = form.querySelector(".form-feedback");
      if (!fb) return;
      fb.innerHTML = "<strong>Thank you, " + esc(name) + ".</strong> Your prototype enquiry for <strong>" + esc(service) + "</strong> in <strong>" + esc(area) + "</strong> has been noted on this demo page. When the live website launches, this form will send straight to the Blackwell Landscaping inbox. For now, tap <a href=\"tel:01428000123\">01428 000 123</a> (placeholder number) to test the call button.";
      fb.classList.add("is-visible");
      fb.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" });
    });
  });
})();
