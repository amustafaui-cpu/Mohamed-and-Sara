/* =========================================================================
   تشغيل الدعوة — مش محتاج تعدّل في الملف ده
   كل التعديلات في js/config.js
   ========================================================================= */
(function () {
  "use strict";
  var C = window.INVITE || {};

  /* ---------- أرقام عربية ---------- */
  var AR = ["٠","١","٢","٣","٤","٥","٦","٧","٨","٩"];
  function digits(str) {
    str = String(str);
    if (!C.arabicNumerals) return str;
    return str.replace(/[0-9]/g, function (d) { return AR[+d]; });
  }
  function pad2(n) { return n < 10 ? "0" + n : String(n); }

  /* ---------- نصوص من الإعدادات ---------- */
  function fillText() {
    var nodes = document.querySelectorAll("[data-cfg]");
    for (var i = 0; i < nodes.length; i++) {
      var key = nodes[i].getAttribute("data-cfg");
      if (C[key]) nodes[i].textContent = C[key];
    }
    var footNames = document.getElementById("footNames");
    if (footNames && C.groom && C.bride) {
      footNames.textContent = C.groom + " و" + C.bride;
    }
    // عنوان الصفحة وبريفيو واتساب
    if (C.pageTitle) document.title = C.pageTitle;
    var ogT = document.getElementById("ogTitle");
    var ogD = document.getElementById("ogDesc");
    var ogI = document.getElementById("ogImg");
    var desc = document.querySelector('meta[name="description"]');
    if (ogT && C.pageTitle) ogT.setAttribute("content", C.pageTitle);
    if (ogD && C.pageDescription) ogD.setAttribute("content", C.pageDescription);
    if (ogI && C.ogImage) ogI.setAttribute("content", C.ogImage);
    if (desc && C.pageDescription) desc.setAttribute("content", C.pageDescription);
  }

  /* ---------- العدّاد ---------- */
  function initCountdown() {
    var box = document.getElementById("countdownBox");
    var done = document.getElementById("cdDone");
    var dEl = document.getElementById("cdDays");
    var hEl = document.getElementById("cdHours");
    var mEl = document.getElementById("cdMins");
    var sEl = document.getElementById("cdSecs");
    if (!box || !dEl) return;

    var target = new Date(C.dateISO).getTime();
    if (isNaN(target)) { box.style.display = "none"; return; }

    function render() {
      var diff = target - Date.now();
      if (diff <= 0) {
        box.classList.add("is-done");
        if (done) done.hidden = false;
        clearInterval(timer);
        return;
      }
      var d = Math.floor(diff / 86400000);
      var h = Math.floor(diff / 3600000) % 24;
      var m = Math.floor(diff / 60000) % 60;
      var s = Math.floor(diff / 1000) % 60;
      dEl.textContent = digits(pad2(d));
      hEl.textContent = digits(pad2(h));
      mEl.textContent = digits(pad2(m));
      sEl.textContent = digits(pad2(s));
    }
    render();
    var timer = setInterval(render, 1000);
  }

  /* ---------- روابط الخريطة والاتصال ---------- */
  function initLinks() {
    var maps = document.getElementById("mapsBtn");
    if (maps && C.mapsUrl) maps.href = C.mapsUrl;
    var call = document.getElementById("callBtn");
    if (call) {
      if (C.phone) {
        call.href = "tel:+" + String(C.phone).replace(/\D/g, "");
      } else {
        call.style.display = "none";
      }
    }
  }

  /* ---------- زرار أضف للتقويم (ملف ICS) ---------- */
  function icsEscape(s) {
    return String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
  }
  function stamp(d) {
    return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  }
  function initCalendar() {
    var btn = document.getElementById("calBtn");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var start = new Date(C.dateISO);
      if (isNaN(start.getTime())) return;
      var end = new Date(start.getTime() + (C.eventHours || 4) * 3600000);
      var title = "فرح " + C.groom + " و" + C.bride;
      var lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Wedding Invitation//AR",
        "CALSCALE:GREGORIAN",
        "METHOD:PUBLISH",
        "BEGIN:VEVENT",
        "UID:" + Date.now() + "@wedding-invite",
        "DTSTAMP:" + stamp(new Date()),
        "DTSTART:" + stamp(start),
        "DTEND:" + stamp(end),
        "SUMMARY:" + icsEscape(title),
        "LOCATION:" + icsEscape((C.venueName || "") + (C.venueAddress ? " - " + C.venueAddress : "")),
        "DESCRIPTION:" + icsEscape(C.pageDescription || title),
        "END:VEVENT",
        "END:VCALENDAR"
      ];
      var blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "wedding-" + (C.groom || "invite") + ".ics";
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    });
  }

  /* ---------- الجاليري وعارض الصور ---------- */
  var lightbox, lbImg, lbIndex = 0, srcs = [];

  function openLightbox(i) {
    lbIndex = i;
    lbImg.src = srcs[lbIndex];
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
  }
  function closeLightbox() {
    lightbox.hidden = true;
    document.body.style.overflow = "";
  }
  function step(n) {
    lbIndex = (lbIndex + n + srcs.length) % srcs.length;
    lbImg.src = srcs[lbIndex];
  }

  function initGallery() {
    var grid = document.getElementById("galGrid");
    lightbox = document.getElementById("lightbox");
    lbImg = document.getElementById("lbImg");
    if (!grid || !lightbox || !lbImg) return;

    srcs = (C.gallery || []).filter(Boolean);
    if (!srcs.length) { grid.style.display = "none"; return; }

    srcs.forEach(function (src, i) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "gal-item reveal";
      btn.setAttribute("aria-label", "عرض الصورة " + (i + 1));
      var img = document.createElement("img");
      img.src = src;
      img.alt = "صورة من صور العروسين " + (i + 1);
      img.loading = i === 0 ? "eager" : "lazy";
      img.decoding = "async";
      btn.appendChild(img);
      btn.addEventListener("click", function () { openLightbox(i); });
      grid.appendChild(btn);
    });

    document.getElementById("lbClose").addEventListener("click", closeLightbox);
    document.getElementById("lbPrev").addEventListener("click", function (e) { e.stopPropagation(); step(-1); });
    document.getElementById("lbNext").addEventListener("click", function (e) { e.stopPropagation(); step(1); });
    lightbox.addEventListener("click", function (e) { if (e.target === lightbox) closeLightbox(); });

    document.addEventListener("keydown", function (e) {
      if (lightbox.hidden) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowRight") step(-1);
      if (e.key === "ArrowLeft") step(1);
    });

    var sx = null;
    lightbox.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lightbox.addEventListener("touchend", function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 45) step(dx > 0 ? -1 : 1);
      sx = null;
    }, { passive: true });
  }

  /* ---------- تأكيد الحضور عبر واتساب ---------- */
  function initRsvp() {
    var form = document.getElementById("rsvpForm");
    var nameEl = document.getElementById("rsvpName");
    var countEl = document.getElementById("rsvpCount");
    if (!form || !nameEl) return;

    function send(attending) {
      var name = (nameEl.value || "").trim();
      if (!name) {
        nameEl.classList.remove("shake");
        void nameEl.offsetWidth;
        nameEl.classList.add("shake");
        nameEl.focus();
        return;
      }
      var phone = String(C.whatsapp || "").replace(/\D/g, "");
      var msg =
        "تأكيد حضور — فرح " + C.groom + " و" + C.bride + "\n" +
        "الاسم: " + name + "\n" +
        "عدد الأفراد: " + (countEl ? countEl.value : "1") + "\n" +
        "الحالة: " + (attending ? "هنحضر إن شاء الله" : "مش هقدر أحضر");
      var url = "https://wa.me/" + phone + "?text=" + encodeURIComponent(msg);
      window.open(url, "_blank", "noopener");
    }

    form.addEventListener("submit", function (e) { e.preventDefault(); send(true); });
    var no = document.getElementById("rsvpNo");
    if (no) no.addEventListener("click", function () { send(false); });
  }

  /* ---------- الموسيقى ---------- */
  function initMusic() {
    var btn = document.getElementById("musicBtn");
    var audio = document.getElementById("music");
    if (!btn || !audio) return;
    if (!C.music) { btn.style.display = "none"; return; }

    audio.src = C.music;
    audio.volume = 0.55;
    audio.addEventListener("error", function () { btn.style.display = "none"; });

    btn.addEventListener("click", function () {
      if (audio.paused) {
        audio.play().then(function () {
          btn.classList.add("is-playing");
          btn.setAttribute("aria-pressed", "true");
          btn.setAttribute("aria-label", "إيقاف الموسيقى");
        }).catch(function () { /* المتصفح رفض التشغيل */ });
      } else {
        audio.pause();
        btn.classList.remove("is-playing");
        btn.setAttribute("aria-pressed", "false");
        btn.setAttribute("aria-label", "تشغيل الموسيقى");
      }
    });
  }

  /* ---------- ظهور العناصر عند النزول ---------- */
  function initReveal() {
    var els = [].slice.call(document.querySelectorAll(".reveal"));
    if (!els.length) return;
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      els.forEach(function (el) { el.classList.add("in"); });
      return;
    }
    var ticking = false;
    function check() {
      ticking = false;
      var vh = window.innerHeight || document.documentElement.clientHeight;
      els = els.filter(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < vh * 0.94 && r.bottom > 0) { el.classList.add("in"); return false; }
        return true;
      });
      if (!els.length) {
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
      }
    }
    function onScroll() {
      if (!ticking) { ticking = true; requestAnimationFrame(check); }
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    check();
  }

  /* ---------- تشغيل ---------- */
  function boot() {
    fillText();
    initCountdown();
    initLinks();
    initCalendar();
    initGallery();
    initRsvp();
    initMusic();
    initReveal();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
