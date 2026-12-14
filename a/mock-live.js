(function () {
  "use strict";

  var state = window.thinginoMock.load();
  var live = state.live;
  var LEDS = [
    ["ir850", "ir850"],
    ["ir940", "ir940"],
    ["white", "white"],
    ["red", "led-red"],
    ["blue", "led-blue"],
    ["green", "led-green"],
  ];

  function mark(el, on) {
    if (!el) return;
    el.classList.toggle("active", !!on);
    el.setAttribute("aria-pressed", on ? "true" : "false");
  }

  function paintWatch() {
    mark(document.getElementById("live-motion"), live.motionOn);
    mark(document.getElementById("live-detect"), live.detectOn);
  }

  function paintDayNight() {
    var btn = document.getElementById("daynight");
    var text = document.getElementById("daynight-text");
    var icon = btn.querySelector("i");
    var mode = live.daynight;
    var night = mode === "night";
    var names = { auto: "Auto mode", day: "Day mode", night: "Night mode" };
    mark(btn, mode === "auto");
    btn.classList.toggle("is-night", night);
    btn.classList.toggle("is-day", mode === "day");
    text.textContent = names[mode] || "Auto mode";
    icon.className = night ? "bi bi-moon-stars" : mode === "day" ? "bi bi-sun" : "bi bi-magic";
    mark(document.getElementById("auto"), mode === "auto");
    mark(document.getElementById("day"), mode === "day");
    mark(document.getElementById("night"), mode === "night");
    mark(document.getElementById("ircut"), live.ircut);
    document.getElementById("daynight-gain").textContent = String(live.gain);
    LEDS.forEach(function (pair) {
      mark(document.getElementById(pair[1]), live.leds[pair[0]]);
      document.getElementById(pair[1] + "-pwm").value = live.pwm[pair[0]];
    });
  }

  function paintPicture() {
    document.getElementById("live-privacy-cover").classList.toggle("d-none", !live.privacy);
    document.getElementById("live-det-box").classList.toggle("d-none", !live.detections);
    document.getElementById("live-mask").classList.toggle("d-none", !live.masks);
    document.getElementById("live-stage-label").textContent = live.stream === "1" ? "Sub stream" : "Main stream";
    var connect = document.getElementById("webrtc-connect");
    connect.innerHTML = live.connected
      ? '<i class="bi bi-stop-circle"></i> Disconnect'
      : '<i class="bi bi-play-circle"></i> Connect';
    document.getElementById("webrtc-status").textContent = live.connected
      ? "PC: connected / ICE: connected"
      : "";
    mark(document.getElementById("live-privacy"), live.privacy);
    mark(document.getElementById("live-mic"), live.mic);
    mark(document.getElementById("live-speaker"), live.speaker);
    mark(document.getElementById("live-masks"), live.masks);
    mark(document.getElementById("live-det"), live.detections);
    mark(document.getElementById("webrtc-mute"), live.listen);
  }

  function save() {
    state.live = live;
    state.rec.audioInFile = live.mic;
    window.thinginoMock.save(state);
  }

  if (typeof live.motionOn !== "boolean") live.motionOn = false;
  if (typeof live.detectOn !== "boolean") live.detectOn = false;
  document.getElementById("webrtc-stream").value = live.stream;
  document.getElementById("webrtc-zoom").value = live.zoom || "1";
  paintWatch();
  paintDayNight();
  paintPicture();

  function setWatch(which) {
    var on = which === "motion" ? !live.motionOn : !live.detectOn;
    live.motionOn = which === "motion" ? on : false;
    live.detectOn = which === "detect" ? on : false;
    live.mode = live.detectOn ? "detect" : live.motionOn ? "motion" : "";
    state.det.enabled = live.motionOn || live.detectOn;
    save();
    paintWatch();
  }
  document.getElementById("live-motion").addEventListener("click", function () { setWatch("motion"); });
  document.getElementById("live-detect").addEventListener("click", function () { setWatch("detect"); });
  document.getElementById("webrtc-stream").addEventListener("change", function (ev) {
    live.stream = ev.target.value;
    save();
    paintPicture();
  });
  document.getElementById("webrtc-zoom").addEventListener("change", function (ev) {
    live.zoom = ev.target.value;
    save();
  });
  function closeDayMenu() {
    var inst = bootstrap.Dropdown.getInstance(document.getElementById("daynight"));
    if (inst) inst.hide();
  }
  ["auto", "day", "night"].forEach(function (mode) {
    document.getElementById(mode).addEventListener("click", function (ev) {
      ev.preventDefault();
      live.daynight = mode;
      if (mode === "day") live.ircut = true;
      if (mode === "night") live.ircut = false;
      save();
      paintDayNight();
      closeDayMenu();
    });
  });
  document.getElementById("ircut").addEventListener("click", function (ev) {
    ev.stopPropagation();
    live.ircut = !live.ircut;
    save();
    paintDayNight();
  });
  LEDS.forEach(function (pair) {
    document.getElementById(pair[1]).addEventListener("click", function (ev) {
      ev.stopPropagation();
      live.leds[pair[0]] = !live.leds[pair[0]];
      save();
      paintDayNight();
    });
    document.getElementById(pair[1] + "-pwm").addEventListener("input", function (ev) {
      ev.stopPropagation();
      var n = Number(ev.target.value);
      live.pwm[pair[0]] = Number.isFinite(n) ? n : 0;
      save();
    });
    document.getElementById(pair[1] + "-pwm").addEventListener("click", function (ev) {
      ev.stopPropagation();
    });
  });

  function toggle(id, key) {
    document.getElementById(id).addEventListener("click", function () {
      live[key] = !live[key];
      if (key === "mic") state.rec.audioInFile = live.mic;
      save();
      paintPicture();
    });
  }
  toggle("live-privacy", "privacy");
  toggle("live-mic", "mic");
  toggle("live-speaker", "speaker");
  toggle("live-masks", "masks");
  toggle("live-det", "detections");
  toggle("webrtc-mute", "listen");

  document.getElementById("webrtc-connect").addEventListener("click", function () {
    live.connected = !live.connected;
    save();
    paintPicture();
  });

  var talk = document.getElementById("webrtc-talk");
  function talkDown(ev) {
    ev.preventDefault();
    talk.classList.add("active");
  }
  function talkUp() {
    talk.classList.remove("active");
  }
  talk.addEventListener("pointerdown", talkDown);
  talk.addEventListener("pointerup", talkUp);
  talk.addEventListener("pointerleave", talkUp);
  talk.addEventListener("pointercancel", talkUp);

  var host = location.hostname || "camera";
  var origin = location.origin;
  var entries = [
    { label: "RTSP Ch0", url: "rtsp://" + host + ":554/ch0" },
    { label: "RTSP Ch1", url: "rtsp://" + host + ":554/ch1" },
    { label: "MJPEG Ch0", url: origin + "/x/ch0.mjpg" },
    { label: "MJPEG Ch1", url: origin + "/x/ch1.mjpg" },
    { label: "Snapshot Ch0", url: origin + "/x/ch0.jpg" },
    { label: "Snapshot Ch1", url: origin + "/x/ch1.jpg" },
  ];
  var list = document.getElementById("preview-endpoint-list");
  var menu = document.getElementById("preview-endpoint-dropdown-menu");
  entries.forEach(function (entry) {
    var link = document.createElement("a");
    link.className = "preview-endpoint-link";
    link.href = entry.url;
    link.dataset.copyUrl = entry.url;
    link.title = entry.label + ": " + entry.url;
    link.setAttribute("aria-label", entry.label + " endpoint");
    link.innerHTML = '<span class="preview-endpoint-short">' + entry.label + '</span><span class="preview-endpoint-hint"><i class="bi bi-clipboard"></i></span>';
    link.addEventListener("click", function (ev) {
      ev.preventDefault();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(entry.url).catch(function () {});
      }
      link.classList.add("copied");
      setTimeout(function () { link.classList.remove("copied"); }, 1200);
    });
    list.appendChild(link);
    var li = document.createElement("li");
    var item = link.cloneNode(true);
    item.className = "dropdown-item preview-endpoint-dropdown-item";
    item.addEventListener("click", function (ev) {
      ev.preventDefault();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(entry.url).catch(function () {});
      }
    });
    li.appendChild(item);
    menu.appendChild(li);
  });
})();
