(function () {
  "use strict";

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function unit(n) {
    var x = Math.sin(n) * 10000;
    return x - Math.floor(x);
  }

  function buildDay() {
    var out = [];
    var n = 1;
    var classes = ["person", "car", "animal"];
    function add(h, mi, sec, dur, kind, who, amount) {
      out.push({
        id: "c" + n,
        at: "2026-12-13T" + pad2(h) + ":" + pad2(mi) + ":" + pad2(sec),
        dur: dur,
        stream: unit(n * 3.1) > 0.45 ? "Main" : "Sub",
        type: kind,
        cls: who || "",
        motion: amount || 0,
      });
      n += 1;
    }
    var pre = 5;
    var post = 5;
    function addEvent(h, mi, sec, body, kind, who, amount) {
      var start = h * 3600 + mi * 60 + sec - pre;
      if (start < 0) start = 0;
      add(Math.floor(start / 3600), Math.floor((start % 3600) / 60), start % 60, pre + body + post, kind, who, amount);
    }
    for (var h = 0; h < 24; h++) {
      for (var mi = 0; mi < 60; mi += 5) {
        add(h, mi, 0, 300, "continuous", "", 0);
      }
      var bursts = h < 6 ? 1 : 3 + Math.floor(unit(h * 5.3) * 3);
      for (var b = 0; b < bursts; b++) {
        addEvent(
          h,
          1 + Math.floor(unit(h * 40 + b * 7.2) * 55),
          Math.floor(unit(h * 11 + b) * 50),
          8 + Math.floor(unit(h * 19 + b * 3.4) * 20),
          "motion",
          "",
          0.25 + unit(h * 13 + b) * 0.75
        );
      }
      if (unit(h * 9.7) > 0.4) {
        addEvent(h, 5 + Math.floor(unit(h * 8.1) * 45), 10, 4 + Math.floor(unit(h) * 8), "detect", classes[h % 3], 0);
      }
      if (unit(h * 17.3) > 0.62) {
        addEvent(h, 8 + Math.floor(unit(h * 4.4) * 40), 20, 4 + Math.floor(unit(h * 2.2) * 10), "alert", classes[(h + 1) % 3], 0);
      }
      if (unit(h * 6.1) > 0.28) {
        addEvent(
          h,
          3 + Math.floor(unit(h * 23.4) * 50),
          Math.floor(unit(h * 3.3) * 40),
          6 + Math.floor(unit(h * 8.8) * 16),
          "microphone",
          "",
          0.2 + unit(h * 4.7) * 0.8
        );
      }
    }
    return out;
  }

  var SAMPLE_CLIPS = buildDay();
  var CLIPS = SAMPLE_CLIPS;

  function buildStills() {
    var out = [];
    var n = 1;
    var classes = ["person", "car", "animal"];
    var kinds = ["detect", "alert", "motion", "timelapse"];
    function push(day, h, mi, kind, who) {
      var label = kind === "timelapse"
        ? "Timelapse " + pad2(h) + ":" + pad2(mi)
        : proper(kind) + (who ? " (" + proper(who) + ")" : "");
      out.push({
        id: "s" + n,
        at: day + "T" + pad2(h) + ":" + pad2(mi) + ":00",
        type: kind,
        cls: who || "",
        label: label,
      });
      n += 1;
    }
    for (var h = 0; h < 24; h++) {
      var count = h < 6 ? 1 : 3;
      for (var i = 0; i < count; i++) {
        var kind = (h % 4 === 0 && i === 0) ? "timelapse" : kinds[Math.floor(unit(h * 9 + i * 4.1) * 3)];
        var mi = Math.floor(unit(h * 13.7 + i * 5.2) * 59);
        var who = kind === "motion" || kind === "timelapse" ? "" : classes[(h + i) % 3];
        push("2026-12-13", h, mi, kind, who);
      }
    }
    push("2026-12-12", 20, 0, "detect", "car");
    push("2026-12-12", 12, 0, "timelapse", "");
    push("2026-12-11", 9, 30, "motion", "");
    return out;
  }

  var SAMPLE_STILLS = buildStills();
  var STILLS = SAMPLE_STILLS;
  var datasets = { sample: null };
  var datasetId = "sample";
  var localMedia = null;

  var AUDIO = [
    { id: "a1", at: "2026-12-13T20:15:00", dur: 240, format: "AAC", rate: "48 kHz" },
    { id: "a2", at: "2026-12-13T18:00:00", dur: 720, format: "Opus", rate: "48 kHz" },
    { id: "a3", at: "2026-12-13T12:00:00", dur: 480, format: "AAC", rate: "16 kHz" },
    { id: "a4", at: "2026-12-12T21:10:00", dur: 360, format: "WAV", rate: "48 kHz" },
    { id: "a5", at: "2026-12-11T07:40:00", dur: 180, format: "Opus", rate: "16 kHz" },
  ];

  var view = "recordings";
  var zoom = 60;
  var type = "all";
  var cls = "all";
  var date = "2026-12-13";
  var dateTo = "2026-12-13";
  var openId = CLIPS[0].id;
  CLIPS.forEach(function (c) {
    var aim = new Date("2026-12-13T14:11:31").getTime();
    if (Math.abs(new Date(c.at).getTime() - aim) < Math.abs(new Date(CLIPS.filter(function (x) { return x.id === openId; })[0].at).getTime() - aim)) {
      openId = c.id;
    }
  });
  var playing = false;
  var playTimer = null;
  var playIndex = 0;
  var exportStart = null;
  var exportEnd = null;
  var rangeOn = false;
  var deleted = {};
  var picked = {};
  var pickAnchor = null;
  var pendingDelete = [];
  var pendingWereAudio = false;
  var locked = {};
  var labels = {};
  var editingNote = null;
  var focusNote = false;
  var noteLive = null;
  var noteGen = 0;
  var showDet = true;
  var audioOn = true;
  var motionBoxes = false;
  var speed = 1;
  var frameSkip = 0;
  var timelineArmed = false;
  var playAt = null;
  var scrubbing = false;
  var scrubX = 0;
  var scrubMoved = false;

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function addDays(dateStr, n) {
    var d = new Date(dateStr + "T00:00:00");
    d.setDate(d.getDate() + n);
    return d;
  }

  function ymd(d) {
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + m + "-" + day;
  }

  function clock(iso) {
    return iso.slice(11, 16);
  }

  function dayOf(iso) {
    return iso.slice(0, 10);
  }

  function span() {
    if (view === "snapshots" || view === "timelapse") {
      var a = date;
      var b = dateTo;
      if (b < a) {
        var swap = a;
        a = b;
        b = swap;
      }
      var days = Math.round((addDays(b, 0) - addDays(a, 0)) / 86400000) + 1;
      return { t0: addDays(a, 0).getTime(), t1: addDays(b, 1).getTime(), days: Math.max(1, days), start: a };
    }
    return {
      t0: addDays(date, 0).getTime(),
      t1: addDays(date, 1).getTime(),
      days: 1,
      start: date,
    };
  }

  function inSpan(iso) {
    var t = new Date(iso).getTime();
    var s = span();
    return t >= s.t0 && t < s.t1;
  }

  function typeOk(item) {
    return type === "all" || item.type === type;
  }

  function classOk(item) {
    if (cls === "all") return true;
    return item.cls === cls;
  }

  function clips() {
    return CLIPS.filter(function (c) {
      return !deleted[c.id] && inSpan(c.at) && typeOk(c) && classOk(c);
    }).sort(function (a, b) {
      return a.at < b.at ? -1 : 1;
    });
  }

  function stillsInRange() {
    return STILLS.filter(function (s) {
      return inSpan(s.at);
    });
  }

  function stills() {
    return stillsInRange().filter(function (s) {
      return typeOk(s) && classOk(s);
    }).sort(function (a, b) {
      return a.at < b.at ? 1 : -1;
    });
  }

  function audios() {
    return AUDIO.filter(function (a) {
      return !deleted[a.id] && dayOf(a.at) === date;
    });
  }

  function btn(act, icon, text, pressed) {
    var clsName = "btn btn-outline-secondary" + (pressed === true ? " mock-on" : "");
    var aria = pressed === undefined ? "" : ' aria-pressed="' + (pressed ? "true" : "false") + '"';
    return '<button type="button" class="' + clsName + '" data-act="' + act + '"' + aria + ">" +
      (icon ? '<i class="bi ' + icon + '"></i> ' : "") + text + "</button>";
  }

  function iconBtn(act, icon, title) {
    return '<button type="button" class="btn btn-outline-secondary" data-act="' + act + '" title="' + title + '" aria-label="' + title + '"><i class="bi ' + icon + '"></i></button>';
  }

  function zoomPair() {
    return '<span class="tl-zoom">' + iconBtn("zoom-out", "bi-zoom-out", "Zoom out") + iconBtn("zoom-in", "bi-zoom-in", "Zoom in") + "</span>";
  }

  function playButton() {
    return playing
      ? btn("play", "bi-stop-fill", "Stop", true)
      : btn("play", "bi-play-fill", "Play");
  }

  function evClass(type) {
    return type ? "ev-" + type : "";
  }

  function shotCaption(s) {
    var bits = '<span class="file-event ' + evClass(s.type) + '">' + esc(proper(s.type)) + "</span>";
    if (s.cls) bits += ' <span class="file-class">(' + esc(proper(s.cls)) + ")</span>";
    return '<span class="mock-shot-label">' + bits + "</span>";
  }

  function dropMenu(id, current, items) {
    var chosen = items[0];
    items.forEach(function (o) {
      if (o.value === current) chosen = o;
    });
    function faceClass(o) {
      if (o.kind) return " file-event " + evClass(o.kind);
      if (o.upper) return " file-class";
      return "";
    }
    var html = '<div class="mock-drop" data-drop="' + id + '">';
    html += '<button type="button" class="form-select mock-drop-btn" data-act="drop" aria-haspopup="listbox" aria-expanded="false">';
    html += '<span class="mock-drop-value' + faceClass(chosen) + '">' + esc(chosen.label) + "</span></button>";
    html += '<div class="mock-drop-menu" role="listbox" hidden>';
    items.forEach(function (o) {
      var on = o.value === chosen.value ? " is-on" : "";
      html += '<button type="button" role="option" class="mock-drop-item' + faceClass(o) + on + '" data-act="drop-item" data-drop="' + id + '" data-value="' + esc(o.value) + '">' + esc(o.label) + "</button>";
    });
    html += "</div></div>";
    return html;
  }

  function closeDrops() {
    document.querySelectorAll(".mock-drop.is-open").forEach(function (wrap) {
      wrap.classList.remove("is-open");
      var menu = wrap.querySelector(".mock-drop-menu");
      var button = wrap.querySelector(".mock-drop-btn");
      if (menu) menu.hidden = true;
      if (button) button.setAttribute("aria-expanded", "false");
    });
  }

  function typeDrop(kind) {
    var opts = [
      { value: "all", label: "All" },
      { value: "motion", label: "Motion", kind: "motion" },
      { value: "detect", label: "Detect", kind: "detect" },
      { value: "alert", label: "Alert", kind: "alert" },
    ];
    if (kind === "recordings") {
      opts.splice(1, 0, { value: "continuous", label: "Continuous", kind: "continuous" });
      opts.splice(3, 0, { value: "microphone", label: "Microphone", kind: "microphone" });
    }
    if (kind === "stills") opts.push({ value: "timelapse", label: "Timelapse" });
    var counts = null;
    if (kind === "stills") {
      counts = { all: 0, motion: 0, detect: 0, alert: 0, timelapse: 0 };
      stillsInRange().forEach(function (s) {
        counts.all += 1;
        if (counts[s.type] !== undefined) counts[s.type] += 1;
      });
    }
    if (counts) {
      opts.forEach(function (o) {
        o.label += " (" + counts[o.value] + ")";
      });
    }
    return dropMenu("type", type, opts);
  }

  function viewMenu() {
    return dropMenu("view", view, [
      { value: "recordings", label: "Recordings" },
      { value: "snapshots", label: "Snapshots" },
      { value: "timelapse", label: "Timelapse" },
      { value: "audio", label: "Audio" },
    ]);
  }

  function classDrop(withCounts) {
    var counts = null;
    if (withCounts) {
      counts = { all: 0, person: 0, car: 0, animal: 0 };
      stillsInRange().forEach(function (s) {
        counts.all += 1;
        if (counts[s.cls] !== undefined) counts[s.cls] += 1;
      });
    }
    var opts = ["all", "person", "car", "animal"].map(function (c) {
      var label = c === "all" ? "All classes" : proper(c);
      if (counts) label += " (" + counts[c] + ")";
      return { value: c, label: label, upper: c !== "all" };
    });
    return dropMenu("class", cls, opts);
  }

  function stopPlay() {
    playing = false;
    if (playTimer) {
      clearInterval(playTimer);
      playTimer = null;
    }
  }

  function setStatus(text) {
    document.getElementById("play-status").textContent = text || "";
  }

  function askDelete(ids) {
    var open = [];
    var skipped = 0;
    ids.forEach(function (rid) {
      if (!rid || deleted[rid]) return;
      if (locked[rid]) skipped += 1;
      else open.push(rid);
    });
    if (!open.length) {
      setStatus(skipped ? "Locked files stay." : "Nothing to delete.");
      return;
    }
    pendingDelete = open;
    var audioFiles = open.every(function (rid) { return String(rid).indexOf("a") === 0; });
    pendingWereAudio = audioFiles;
    var one = audioFiles ? "audio file" : "recording";
    var many = audioFiles ? "audio files" : "recordings";
    var noun = open.length === 1 ? "1 " + one : open.length + " " + many;
    var extra = skipped ? " " + skipped + " locked " + (skipped === 1 ? one : many) + " stay." : "";
    document.getElementById("delete-modal-label").textContent = "Delete " + many;
    document.getElementById("delete-body").textContent = "Delete " + noun + "?" + extra;
    bootstrap.Modal.getOrCreateInstance(document.getElementById("deleteModal")).show();
  }

  function boxStyle(box) {
    return "left:" + (box[0] * 100) + "%;top:" + (box[1] * 100) + "%;width:" + (box[2] * 100) + "%;height:" + (box[3] * 100) + "%";
  }

  function boxAt(clip, t) {
    var box = clip.box;
    if (!box) return null;
    var path = clip.path || [];
    if (!path.length) return box;
    var w = box[2];
    var h = box[3];
    var pt = path[0];
    for (var i = 0; i < path.length; i++) {
      if (path[i][2] <= t) pt = path[i];
      else {
        var prev = i ? path[i - 1] : path[i];
        var next = path[i];
        var span = next[2] - prev[2];
        var u = span ? (t - prev[2]) / span : 0;
        pt = [prev[0] + (next[0] - prev[0]) * u, prev[1] + (next[1] - prev[1]) * u];
        break;
      }
    }
    return [pt[0] - w / 2, pt[1] - h, w, h];
  }

  function clearLiveBoxes() {
    var host = document.getElementById("play-live-boxes");
    if (host) host.innerHTML = "";
  }

  function addLiveBox(box, text) {
    var host = document.getElementById("play-live-boxes");
    if (!host || !box) return;
    var el = document.createElement("div");
    el.className = "mock-box";
    el.style.cssText = boxStyle(box);
    el.textContent = text || "";
    host.appendChild(el);
  }

  function paintStage() {
    var picture = document.getElementById("play-picture");
    var label = document.getElementById("play-stage-label");
    var box = document.getElementById("play-det-box");
    var motion = document.getElementById("play-motion-box");
    clearLiveBoxes();
    if (view === "audio" || view === "snapshots") {
      picture.classList.add("d-none");
      return;
    }
    picture.classList.remove("d-none");
    var text = "Nothing open";
    var det = false;
    var mot = false;
    if (view === "recordings") {
      var clip = CLIPS.filter(function (c) { return c.id === openId; })[0];
      if (clip) {
        var name = labels[clip.id] ? " · " + labels[clip.id] : "";
        text = (playing ? "Playing " : "Stopped ") + playLabel(playAt || new Date(clip.at).getTime()) + " " + clip.stream + ", " + clip.type + name;
        if (!audioOn) text += " · no audio";
        det = !localMedia && showDet && (clip.type === "detect" || clip.type === "alert");
        mot = !localMedia && motionBoxes && clip.type === "motion";
        if (localMedia && showDet && playAt !== null) {
          var t = playAt / 1000;
          CLIPS.forEach(function (c) {
            if (c.type !== "detect" && c.type !== "alert") return;
            if (!c.box) return;
            var t0 = new Date(c.at).getTime() / 1000;
            if (t < t0 || t > t0 + (c.dur || 0)) return;
            addLiveBox(boxAt(c, t), c.cls || "");
          });
        }
      }
    } else {
      var still = STILLS.filter(function (s) { return s.id === openId; })[0];
      if (still) {
        text = (playing ? "Playing " : "") + still.label + " " + dayOf(still.at) + " " + clock(still.at);
      }
    }
    label.textContent = text;
    box.classList.toggle("d-none", !det);
    motion.classList.toggle("d-none", !mot);
    syncVideo();
  }

  function syncVideo() {
    var video = document.getElementById("play-video");
    var img = document.querySelector("#play-picture img");
    if (!video) return;
    var start = localMedia ? new Date(localMedia.start).getTime() : 0;
    var end = localMedia ? new Date(localMedia.end).getTime() : 0;
    var on = !!(localMedia && localMedia.video && view === "recordings" && playAt !== null && playAt >= start && playAt <= end);
    if (!on) {
      if (!video.paused) video.pause();
      video.classList.add("d-none");
      if (img) img.classList.remove("d-none");
      return;
    }
    video.classList.remove("d-none");
    if (img) img.classList.add("d-none");
    if (video.getAttribute("src") !== localMedia.video) video.src = localMedia.video;
    var t = (playAt - start) / 1000;
    var rate = Math.min(8, Math.max(0.25, speed || 1));
    if (playing) {
      video.playbackRate = rate;
      if (video.paused) video.play().catch(function () {});
      if (Math.abs(video.currentTime - t) > 0.5) video.currentTime = t;
    } else {
      if (!video.paused) video.pause();
      if (!isNaN(video.currentTime) && Math.abs(video.currentTime - t) > 0.04) video.currentTime = t;
    }
  }

  function applyDataset(id) {
    stopPlay();
    datasetId = id === "local" && datasets.local ? "local" : "sample";
    if (datasetId === "local") {
      CLIPS = datasets.local.clips || [];
      STILLS = datasets.local.stills || [];
      localMedia = datasets.local;
      date = datasets.local.date || date;
      dateTo = datasets.local.dateTo || date;
    } else {
      CLIPS = SAMPLE_CLIPS;
      STILLS = SAMPLE_STILLS;
      localMedia = null;
      date = "2026-12-13";
      dateTo = "2026-12-13";
    }
    picked = {};
    openId = (CLIPS[0] && CLIPS[0].id) || "";
    playAt = CLIPS[0] ? new Date(CLIPS[0].at).getTime() : null;
    render();
  }

  function motionTicks(item, s, extra) {
    var start = new Date(item.at).getTime();
    var end = start + (item.dur || 30) * 1000;
    var html = "";
    var n = 0;
    var cls = extra ? " " + extra : "";
    for (var t = start; t < end; t += 1500) {
      n += 1;
      if (unit(n * 17 + start / 1000) < 0.14) continue;
      var left = ((t - s.t0) / (s.t1 - s.t0)) * 100;
      if (left < 0 || left > 100) continue;
      var amp = 8 + Math.round(unit(n * 13 + start / 1000) * (16 + (item.motion || 0.5) * 68));
      html += '<div class="tl-mtick' + cls + '" style="left:' + left.toFixed(3) + "%;height:" + amp + '%"></div>';
    }
    return html;
  }

  function usesTimeline() {
    return view === "recordings" || view === "snapshots" || view === "timelapse" || view === "audio";
  }

  function spanMinutes(s) {
    return Math.max(1, Math.round((s.t1 - s.t0) / 60000));
  }

  function tickStep() {
    var host = document.getElementById("play-root");
    var width = host && host.clientWidth ? host.clientWidth : 480;
    var count = Math.max(3, Math.floor(width / 52));
    var raw = zoom / count;
    var steps = [1, 5, 10, 15, 20, 30, 60];
    var step = 60;
    for (var i = 0; i < steps.length; i++) {
      if (steps[i] >= raw) {
        step = steps[i];
        break;
      }
    }
    return step;
  }

  function audioSeconds(a) {
    return Number(a.dur) || 1;
  }

  function ticks(s) {
    var html = "";
    if (usesTimeline()) {
      var total = spanMinutes(s);
      var step = tickStep();
      for (var m = 0; m <= total; m += step) {
        var when = new Date(s.t0 + m * 60000);
        var clockLabel = pad2(when.getHours()) + ":" + pad2(when.getMinutes());
        var at = total ? (m / total) * 100 : 0;
        html += '<span style="left:' + at.toFixed(4) + '%">' + (s.days > 1 ? ymd(when).slice(5) + " " + clockLabel : clockLabel) + "</span>";
      }
      return html;
    }
    for (var i = 0; i <= s.days; i++) {
      var when = new Date(s.t0 + (i * (s.t1 - s.t0)) / s.days);
      var label = s.days === 1 ? String(when.getHours()).padStart(2, "0") + ":00" : ymd(when).slice(5);
      var atDay = s.days ? (i / s.days) * 100 : 0;
      html += '<span style="left:' + atDay.toFixed(4) + '%">' + label + "</span>";
    }
    return html;
  }

  function pct(t, s) {
    return ((t - s.t0) / (s.t1 - s.t0)) * 100;
  }

  function timeline(items, mode) {
    var s = span();
    var shade = "";
    var marks = "";
    if (usesTimeline()) {
      var minutes = spanMinutes(s);
      for (var minute = 0; minute <= minutes; minute += 1) {
        var at = (minute / minutes) * 100;
        marks += '<div class="tl-ruler' + (minute % 5 === 0 ? " major" : "") + '" style="left:' + at.toFixed(4) + '%"></div>';
      }
    }
    items.forEach(function (item) {
      var t = new Date(item.at).getTime();
      var left = pct(t, s);
      if (left < 0 || left > 100) return;
      var spanW = Math.max(0.35, ((item.dur || 20) * 1000 / (s.t1 - s.t0)) * 100);
      if (item.type === "detect" || item.type === "alert") {
        shade += '<div class="tl-shade ' + evClass(item.type) + '" style="left:' + left + "%;width:" + spanW + '%"></div>';
      } else if (item.type === "continuous" || item.type === "audio") {
        var width = Math.max(0.4, ((item.dur || 60) * 1000 / (s.t1 - s.t0)) * 100);
        marks += '<div class="tl-line" style="left:' + left + "%;width:" + width + '%"></div>';
        if (item.type === "audio") marks += motionTicks(item, s, "mic");
      } else if (item.type === "motion") {
        marks += motionTicks(item, s, "");
      } else if (item.type === "microphone") {
        marks += motionTicks(item, s, "mic");
      } else if (item.type === "timelapse") {
        marks += '<div class="tl-tick timelapse" style="left:' + left + '%"></div>';
      }
    });
    if (view === "recordings" && rangeOn && exportStart !== null && exportEnd !== null) {
      var a = Math.min(exportStart, exportEnd);
      var b = Math.max(exportStart, exportEnd);
      marks += '<div class="tl-range" style="left:' + (a * 100) + "%;width:" + ((b - a) * 100) + '%"></div>';
      marks += '<div class="tl-handle tl-handle-start" data-edge="start" style="left:' + (a * 100) + '%"><span>' + rangeClock(a) + "</span></div>";
      marks += '<div class="tl-handle tl-handle-end" data-edge="end" style="left:' + (b * 100) + '%"><span>' + rangeClock(b) + "</span></div>";
    }
    if (usesTimeline() && playAt !== null) {
      var head = Math.min(100, Math.max(0, ((playAt - s.t0) / (s.t1 - s.t0)) * 100));
      marks += '<div class="tl-play" style="left:' + head + '%"><span class="tl-play-label">' + playLabel(playAt) + "</span></div>";
    }
    var width = usesTimeline()
      ? (spanMinutes(s) / zoom) * 100
      : (mode === "export" ? s.days * 100 : Math.max(100, s.days * 50));
    var caption = view === "recordings"
      ? '<p class="text-secondary small mb-2">Continuous is the thin blue line. Motion is fine yellow ticks through the middle. Microphone is the same ticks in light green. Detect is an amber shaded bar. Alert is a red shaded bar. The timeline opens at one hour. Two hours is the most zoomed out view.</p>'
      : "";
    return '<div class="tl-scroll" id="tl-scroll"><div class="tl" style="width:' + width + '%">' + shade + marks + '</div><div class="tl-ticks" style="width:' + width + '%">' + ticks(s) + "</div></div>" + caption;
  }

  function slot(id) {
    var lockOn = locked[id] ? " is-on" : "";
    return '<span class="file-slot">' +
      '<button type="button" class="btn btn-outline-secondary' + lockOn + '" data-act="lock" data-id="' + id + '" title="Lock"><i class="bi bi-lock"></i></button>' +
      '<button type="button" class="btn btn-outline-secondary" data-act="delete" data-id="' + id + '" title="Delete"><i class="bi bi-trash"></i></button>' +
      '<button type="button" class="btn btn-outline-secondary" data-act="download" data-id="' + id + '" title="Download"><i class="bi bi-download"></i></button>' +
      "</span>";
  }

  function durationText(sec) {
    sec = Math.round(sec || 0);
    return Math.floor(sec / 60) + ":" + pad2(sec % 60);
  }

  function startText(iso) {
    var start = new Date(iso);
    return pad2(start.getHours()) + ":" + pad2(start.getMinutes()) + ":" + pad2(start.getSeconds());
  }

  function proper(s) {
    return String(s || "").replace(/\b[a-z]/g, function (ch) { return ch.toUpperCase(); });
  }

  function eventText(c) {
    return proper(c.type || "");
  }

  function noteCell(c) {
    if (editingNote === c.id) {
      var value = noteLive !== null ? noteLive : (labels[c.id] || "");
      return '<span class="file-notes is-editing" data-act="notes" data-id="' + c.id + '">' +
        '<input type="text" class="form-control form-control-sm" data-act="note-input" data-id="' + c.id + '" value="' + esc(value) + '" aria-label="Notes">' +
        "</span>";
    }
    return '<span class="file-notes">' +
      '<button type="button" class="btn btn-outline-secondary" data-act="edit-note" data-id="' + c.id + '" title="Edit note"><i class="bi bi-pencil"></i></button>' +
      '<span class="file-note-text">' + esc(labels[c.id] || "") + "</span>" +
      "</span>";
  }

  function render() {
    var fileBox = document.querySelector(".file-table.mock-file-scroll");
    var keepScroll = fileBox ? fileBox.scrollTop : 0;
    var liveNote = document.querySelector(".file-notes.is-editing input");
    if (liveNote && editingNote) noteLive = liveNote.value;
    document.body.classList.toggle("view-snapshots", view === "snapshots");
    var actions = document.getElementById("play-actions");
    var filters = document.getElementById("play-filters");
    var under = document.getElementById("play-under");
    var html = "";
    var filter = "";
    var below = "";
    var gridHtml = "";

    if (view === "recordings") {
      html += '<span class="play-pair">' + playButton() + speedDrop() + "</span>";
      html += frameStep();
      html += btn("det", "", "Show detections", showDet);
      html += btn("audio", "", "Audio", audioOn);
      html += btn("motion", "", "Motion boxes", motionBoxes);
      filter += '<input type="date" class="form-control" id="play-date" value="' + date + '">';
      filter += typeDrop("recordings");
      filter += classDrop();
      filter += btn("select-range", "bi-bounding-box", "Select time range", rangeOn);
      filter += btn("export", "bi-box-arrow-up", "Export");
      var list = clips();
      var pickedNow = list.filter(function (c) { return picked[c.id]; });
      if (pickedNow.length) filter += btn("delete-selected", "bi-trash", "Delete " + pickedNow.length);
      filter += zoomPair();
      if (!list.some(function (c) { return c.id === openId; }) && list[0]) openId = list[0].id;
      var bounds = span();
      if (playAt === null || playAt < bounds.t0 || playAt >= bounds.t1) {
        var seed = CLIPS.filter(function (c) { return c.id === openId; })[0];
        playAt = seed ? new Date(seed.at).getTime() : bounds.t0;
      }
      below += timeline(list, "export");
      below += '<div class="file-table mock-file-scroll"><div class="file-sheet">';
      var pickAll = list.length && pickedNow.length === list.length;
      below += '<div class="file-head"><span class="file-check"><input type="checkbox" data-act="pick-all" aria-label="Select all"' +
        (pickAll ? " checked" : "") + '></span><span>Time</span><span>Duration</span><span>Stream</span><span>Event</span><span>Class</span><span>Notes</span><span></span></div>';
      list.forEach(function (c) {
        below += '<div class="file-row' + (picked[c.id] ? " is-picked" : "") + '" data-act="open" data-id="' + c.id + '"' +
          (c.id === openId ? ' aria-current="true"' : "") + ">" +
          '<span class="file-check"><input type="checkbox" data-act="pick" data-id="' + c.id + '" aria-label="Select"' +
          (picked[c.id] ? " checked" : "") + "></span>" +
          '<span class="file-time">' + startText(c.at) + "</span>" +
          '<span class="file-dur">' + durationText(c.dur) + "</span>" +
          '<span class="file-stream">' + esc(c.stream) + "</span>" +
          '<span class="file-event ' + evClass(c.type) + '">' + esc(eventText(c)) + "</span>" +
          '<span class="file-class">' + esc(proper(c.cls)) + "</span>" +
          noteCell(c) +
          slot(c.id) + "</div>";
      });
      if (!list.length) below += '<div class="file-empty text-secondary">No recordings in this span.</div>';
      below += "</div></div>";
    } else if (view === "timelapse") {
      html += playButton();
      html += fpsDrop();
      filter += '<input type="date" class="form-control" id="play-date" value="' + date + '">';
      filter += '<input type="date" class="form-control" id="play-date-to" value="' + dateTo + '">';
      filter += typeDrop("stills");
      filter += classDrop(true);
      filter += exportMenu();
      filter += zoomPair();
      var played = stills();
      if (!played.some(function (s) { return s.id === openId; }) && played[0]) openId = played[0].id;
      var frameNow = played.filter(function (s) { return s.id === openId; })[0];
      var frameBounds = span();
      if (playAt === null || playAt < frameBounds.t0 || playAt >= frameBounds.t1) {
        playAt = frameNow ? new Date(frameNow.at).getTime() : frameBounds.t0;
      }
      below += timeline(played, "show");
      below += '<p class="text-secondary small">Play and Stop step through this range at the frames per second. Drag the timeline to a frame. Export writes a zip of the stills, or one video at that rate.</p>';
    } else if (view === "snapshots") {
      filter += '<input type="date" class="form-control" id="play-date" value="' + date + '">';
      filter += '<input type="date" class="form-control" id="play-date-to" value="' + dateTo + '">';
      filter += typeDrop("stills");
      filter += classDrop(true);
      filter += btn("export-zip", "bi-file-zip", "Export zip");
      filter += zoomPair();
      var shots = stills();
      if (!shots.some(function (s) { return s.id === openId; }) && shots[0]) openId = shots[0].id;
      var shotNow = shots.filter(function (s) { return s.id === openId; })[0];
      var shotBounds = span();
      if (playAt === null || playAt < shotBounds.t0 || playAt >= shotBounds.t1) {
        playAt = shotNow ? new Date(shotNow.at).getTime() : shotBounds.t0;
      }
      gridHtml = '<div class="mock-grid">';
      shots.forEach(function (s) {
        gridHtml += '<div class="mock-shot' + (s.src ? " has-still" : "") + '" data-act="open" data-id="' + s.id + '"' +
          (s.src ? ' style="background-image:url(\'' + esc(s.src) + '\')"' : "") +
          (s.id === openId ? ' aria-current="true"' : "") + ">" +
          (s.box ? '<span class="mock-box" style="' + boxStyle(s.box) + '">' + esc(s.cls || "") + "</span>" : "") +
          '<span class="mock-shot-actions">' +
          '<button type="button" class="btn btn-dark btn-sm" data-act="play-recording" data-id="' + s.id + '" title="Play on the recording timeline"><i class="bi bi-play-fill"></i></button>' +
          '<button type="button" class="btn btn-dark btn-sm" data-act="download" data-id="' + s.id + '" title="Download"><i class="bi bi-download"></i></button>' +
          '<button type="button" class="btn btn-dark btn-sm" data-act="view-larger" data-id="' + s.id + '" title="View larger"><i class="bi bi-arrows-fullscreen"></i></button>' +
          "</span>" + shotCaption(s) + "</div>";
      });
      gridHtml += "</div>";
      if (!shots.length) gridHtml += '<p class="text-secondary mb-0">No snapshots in this range.</p>';
      below += timeline(shots, "show");
      below += '<p class="text-secondary small">A date range, not a clock time. There is no continuous snapshot. Click the timeline to find one still. The grid is that range and those filters.</p>';
    } else {
      filter += '<input type="date" class="form-control" id="play-date" value="' + date + '">';
      filter += playButton();
      filter += btn("export", "bi-box-arrow-up", "Export");
      var files = audios();
      var audioPicked = files.filter(function (a) { return picked[a.id]; });
      if (audioPicked.length) filter += btn("delete-selected", "bi-trash", "Delete " + audioPicked.length);
      filter += zoomPair();
      if (!files.some(function (a) { return a.id === openId; }) && files[0]) openId = files[0].id;
      var audioNow = files.filter(function (a) { return a.id === openId; })[0];
      var audioBounds = span();
      if (playAt === null || playAt < audioBounds.t0 || playAt >= audioBounds.t1) {
        playAt = audioNow ? new Date(audioNow.at).getTime() : audioBounds.t0;
      }
      var audioMarks = files.map(function (a) {
        return {
          id: a.id,
          at: a.at,
          dur: audioSeconds(a),
          type: "audio",
          cls: "",
          motion: 0.25 + unit(audioSeconds(a) * 3.7 + new Date(a.at).getTime() / 80000) * 0.75,
        };
      });
      gridHtml += '<div class="file-table mock-file-scroll"><div class="file-sheet audio-sheet">';
      var audioAll = files.length && audioPicked.length === files.length;
      gridHtml += '<div class="file-head"><span class="file-check"><input type="checkbox" data-act="pick-all" aria-label="Select all"' +
        (audioAll ? " checked" : "") + '></span><span>Time</span><span>Duration</span><span>Format</span><span>Rate</span><span>Notes</span><span></span></div>';
      files.forEach(function (a) {
        gridHtml += '<div class="file-row' + (picked[a.id] ? " is-picked" : "") + '" data-act="open" data-id="' + a.id + '"' +
          (a.id === openId ? ' aria-current="true"' : "") + ">" +
          '<span class="file-check"><input type="checkbox" data-act="pick" data-id="' + a.id + '" aria-label="Select"' +
          (picked[a.id] ? " checked" : "") + "></span>" +
          '<span class="file-time">' + startText(a.at) + "</span>" +
          '<span class="file-dur">' + durationText(a.dur) + "</span>" +
          "<span>" + esc(a.format) + "</span>" +
          "<span>" + esc(a.rate) + "</span>" +
          noteCell(a) +
          slot(a.id) + "</div>";
      });
      if (!files.length) gridHtml += '<div class="file-empty text-secondary">No audio files on this date.</div>';
      gridHtml += "</div></div>";
      below += timeline(audioMarks, "show");
    }

    Object.keys(picked).forEach(function (id) {
      if (deleted[id]) delete picked[id];
    });
    document.getElementById("play-view").innerHTML = viewMenu();
    var dataSlot = document.getElementById("play-data");
    if (dataSlot) {
      if (!datasets.local) {
        dataSlot.hidden = true;
        dataSlot.innerHTML = "";
      } else {
        dataSlot.hidden = false;
        dataSlot.innerHTML = '<select class="form-select" id="play-dataset" aria-label="Recording set">' +
          '<option value="sample"' + (datasetId === "sample" ? " selected" : "") + ">Sample day</option>" +
          '<option value="local"' + (datasetId === "local" ? " selected" : "") + ">" + esc(datasets.local.label || "Local set") + "</option>" +
          "</select>";
      }
    }
    actions.innerHTML = html;
    filters.innerHTML = filter;
    under.innerHTML = below;
    var grid = document.getElementById("play-grid");
    if (view === "snapshots" || view === "audio") {
      grid.classList.remove("d-none");
      grid.innerHTML = gridHtml;
    } else {
      grid.classList.add("d-none");
      grid.innerHTML = "";
    }
    var fileBoxNow = document.querySelector(".file-table.mock-file-scroll");
    if (fileBoxNow) fileBoxNow.scrollTop = keepScroll;
    syncPickUi();
    var zoomIn = filters.querySelector('[data-act="zoom-in"]');
    var zoomOut = filters.querySelector('[data-act="zoom-out"]');
    if (zoomIn) zoomIn.disabled = zoom <= 5;
    if (zoomOut) zoomOut.disabled = zoom >= 120;
    syncPlayingRows();
    paintStage();
    bindNote();
    var scroller = document.getElementById("tl-scroll");
    if (scroller && timelineArmed) scroller.classList.add("is-armed");
    if (scroller && usesTimeline()) {
      requestAnimationFrame(function () {
        var bounds = span();
        var at = playAt === null ? bounds.t0 : playAt;
        var f = (at - bounds.t0) / (bounds.t1 - bounds.t0);
        scroller.scrollLeft = Math.max(0, f * scroller.scrollWidth - scroller.clientWidth / 2);
      });
    }
  }

  function speedDrop() {
    return dropMenu("speed", String(speed), [
      { value: "0.25", label: "1/4×" },
      { value: "0.5", label: "1/2×" },
      { value: "1", label: "1×" },
      { value: "2", label: "2×" },
      { value: "4", label: "4×" },
      { value: "8", label: "8×" },
    ]);
  }

  function frameStep() {
    var opts = "";
    var n;
    for (n = 0; n <= 99; n++) {
      opts += '<option value="' + n + '"' + (n === frameSkip ? " selected" : "") + ">" + n + "</option>";
    }
    return '<span class="frame-step">' +
      iconBtn("frame-back", "bi-chevron-left", "Step back. 0 is one frame.") +
      '<select class="form-select" id="play-skip" title="Frames to skip. 0 steps one frame. 1 to 99 steps that many frames." aria-label="Frames to skip">' + opts + "</select>" +
      iconBtn("frame-fwd", "bi-chevron-right", "Step forward. 0 is one frame.") +
      "</span>";
  }

  function stepFrames(dir) {
    if (view !== "recordings") return;
    var wasPlaying = playing;
    if (playing) stopPlay();
    var frames = frameSkip === 0 ? 1 : frameSkip;
    var fps = (localMedia && localMedia.fps) || 20;
    var s = span();
    if (playAt === null || playAt < s.t0 || playAt >= s.t1) playAt = s.t0;
    var next = playAt + dir * frames * (1000 / fps);
    if (next < s.t0) next = s.t0;
    if (next >= s.t1) next = s.t1 - 1;
    playAt = next;
    if (wasPlaying) render();
    else {
      syncPlayingRows();
      placePlayhead();
      paintStage();
    }
    var label = document.querySelector(".tl-play-label");
    var shown = frameClock(playAt);
    if (label) label.textContent = shown;
    setStatus(shown + (dir < 0 ? " · back " : " · ahead ") + frames + (frames === 1 ? " frame." : " frames."));
  }

  function frameClock(ms) {
    var d = new Date(ms);
    var frac = String(d.getMilliseconds()).padStart(3, "0");
    return playLabel(ms).replace(/ ([AP]M)$/, "." + frac + " $1");
  }

  function releaseFieldFocus() {
    var active = document.activeElement;
    if (!active || !active.closest || !active.closest(".frame-step")) return;
    active.blur();
    setTimeout(function () {
      var still = document.activeElement;
      if (still && still.closest && still.closest(".frame-step")) still.blur();
    }, 0);
  }

  function disarmTimeline() {
    timelineArmed = false;
    var scroller = document.getElementById("tl-scroll");
    if (scroller) scroller.classList.remove("is-armed");
  }

  function armTimeline() {
    if (view !== "recordings") return;
    releaseFieldFocus();
    timelineArmed = true;
    var scroller = document.getElementById("tl-scroll");
    if (scroller) scroller.classList.add("is-armed");
  }

  function frameRate() {
    var store = window.thinginoMock.load();
    var fps = Number(store.timelapse && store.timelapse.playbackFps) || 4;
    return fps < 1 ? 1 : fps;
  }

  function fpsDrop() {
    var fps = frameRate();
    var choices = [1, 2, 4, 8, 15, 30];
    if (choices.indexOf(fps) < 0) choices.unshift(fps);
    return dropMenu("fps", String(fps), choices.map(function (n) {
      return { value: String(n), label: n + " fps" };
    }));
  }

  function exportMenu() {
    return '<div class="mock-drop" data-drop="export-kind">' +
      '<button type="button" class="btn btn-outline-secondary mock-drop-btn" data-act="drop" aria-haspopup="listbox" aria-expanded="false">' +
      '<i class="bi bi-box-arrow-up"></i> Export</button>' +
      '<div class="mock-drop-menu" role="listbox" hidden>' +
      '<button type="button" role="option" class="mock-drop-item" data-act="drop-item" data-drop="export-kind" data-value="zip">Zip</button>' +
      '<button type="button" role="option" class="mock-drop-item" data-act="drop-item" data-drop="export-kind" data-value="video">Video</button>' +
      "</div></div>";
  }

  function setFrameRate(fps) {
    fps = Number(fps) || 4;
    var store = window.thinginoMock.load();
    store.timelapse.playbackFps = fps;
    window.thinginoMock.save(store);
    if (playing && view === "timelapse") armStep();
    render();
    setStatus("Timelapse plays and exports at " + fps + " fps.");
  }

  function playLabel(ms) {
    var d = new Date(ms);
    var h = d.getHours();
    var ap = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    return h + ":" + String(d.getMinutes()).padStart(2, "0") + ":" + String(d.getSeconds()).padStart(2, "0") + " " + ap;
  }

  function clipAt(ms) {
    var list = clips();
    var inside = [];
    list.forEach(function (c) {
      var start = new Date(c.at).getTime();
      var end = start + (c.dur || 1) * 1000;
      if (ms >= start && ms < end) inside.push(c);
    });
    if (inside.length) {
      inside.sort(function (a, b) { return (a.dur || 1) - (b.dur || 1); });
      return inside[0];
    }
    var best = null;
    var dist = Infinity;
    list.forEach(function (c) {
      var start = new Date(c.at).getTime();
      var end = start + (c.dur || 1) * 1000;
      var d = ms < start ? start - ms : ms - end;
      if (d < dist) {
        dist = d;
        best = c;
      }
    });
    return best;
  }

  function placePlayhead() {
    var el = document.querySelector(".tl-play");
    if (!el || playAt === null) return;
    var s = span();
    var head = Math.min(100, Math.max(0, ((playAt - s.t0) / (s.t1 - s.t0)) * 100));
    el.style.left = head + "%";
    var label = el.querySelector(".tl-play-label");
    if (label) label.textContent = playLabel(playAt);
    if (!scrubbing) revealPlayhead(el);
  }

  function revealPlayhead(el) {
    var scroller = document.getElementById("tl-scroll");
    if (!scroller || !el) return;
    var sr = scroller.getBoundingClientRect();
    var er = el.getBoundingClientRect();
    if (er.left < sr.left + 12) scroller.scrollLeft -= sr.left + 28 - er.left;
    else if (er.right > sr.right - 12) scroller.scrollLeft += er.right - (sr.right - 28);
  }

  function clipsCovering(ms) {
    var inside = [];
    clips().forEach(function (c) {
      var start = new Date(c.at).getTime();
      var end = start + (Number(c.dur) || 1) * 1000;
      if (ms >= start && ms < end) inside.push(c);
    });
    inside.sort(function (a, b) { return (a.dur || 1) - (b.dur || 1); });
    return inside;
  }

  function syncPlayingRows() {
    if (view !== "recordings" || playAt === null) return;
    var covering = clipsCovering(playAt);
    if (covering.length) openId = covering[0].id;
    var ids = {};
    covering.forEach(function (c) { ids[c.id] = true; });
    var first = null;
    var last = null;
    document.querySelectorAll(".file-row").forEach(function (el) {
      var on = !!ids[el.getAttribute("data-id")];
      if (on) {
        el.setAttribute("aria-current", "true");
        if (!first) first = el;
        last = el;
      } else {
        el.removeAttribute("aria-current");
      }
    });
    if (!first) return;
    var box = first.closest(".mock-file-scroll");
    if (!box) return;
    var boxRect = box.getBoundingClientRect();
    var top = first.getBoundingClientRect().top;
    var bottom = last.getBoundingClientRect().bottom;
    if (bottom - top >= boxRect.height || top < boxRect.top) box.scrollTop += top - boxRect.top;
    else if (bottom > boxRect.bottom) box.scrollTop += bottom - boxRect.bottom;
  }

  function nearestStill(ms) {
    var list = stills();
    var best = null;
    var dist = Infinity;
    list.forEach(function (item) {
      var d = Math.abs(new Date(item.at).getTime() - ms);
      if (d < dist) {
        dist = d;
        best = item;
      }
    });
    return best;
  }

  function seek(f) {
    var s = span();
    playAt = s.t0 + Math.min(1, Math.max(0, f)) * (s.t1 - s.t0);
    if (view === "timelapse") {
      var near = nearestStill(playAt);
      if (near) {
        openId = near.id;
        playAt = new Date(near.at).getTime();
        var list = stills();
        for (var i = 0; i < list.length; i++) {
          if (list[i].id === near.id) playIndex = i;
        }
      }
    }
    syncPlayingRows();
    placePlayhead();
    paintStage();
  }

  function startRecordingPlay() {
    stopPlay();
    playing = true;
    var s = span();
    if (playAt === null || playAt < s.t0 || playAt >= s.t1) playAt = s.t0;
    var last = Date.now();
    paintStage();
    playTimer = setInterval(function () {
      var now = Date.now();
      playAt += (now - last) * speed;
      last = now;
      var bounds = span();
      if (playAt >= bounds.t1) playAt = bounds.t0;
      syncPlayingRows();
      placePlayhead();
      paintStage();
    }, 100);
  }

  function fraction(ev, tl) {
    var r = tl.getBoundingClientRect();
    return Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width));
  }

  var scrubPointer = null;
  var scrubEv = null;
  var scrubFrame = 0;
  var rangeDragging = null;
  var rangePointer = null;
  var rangeEv = null;
  var rangeFrame = 0;

  function scrubTo(ev) {
    var scroller = document.getElementById("tl-scroll");
    var tl = scroller && scroller.querySelector(".tl");
    if (!scroller || !tl) return;
    var sr = scroller.getBoundingClientRect();
    var margin = 28;
    var maxScroll = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
    if (ev.clientX >= sr.right - margin) {
      scroller.scrollLeft = Math.min(maxScroll, scroller.scrollLeft + Math.max(10, ev.clientX - (sr.right - margin)));
    } else if (ev.clientX <= sr.left + margin) {
      scroller.scrollLeft = Math.max(0, scroller.scrollLeft - Math.max(10, (sr.left + margin) - ev.clientX));
    }
    var r = tl.getBoundingClientRect();
    var x = Math.min(sr.right, Math.max(sr.left, ev.clientX));
    seek((x - r.left) / Math.max(1, r.width));
  }

  function scrubLoop() {
    if (!scrubbing || !scrubEv) {
      scrubFrame = 0;
      return;
    }
    scrubTo(scrubEv);
    scrubFrame = requestAnimationFrame(scrubLoop);
  }

  function rangeClock(f) {
    var s = span();
    var d = new Date(s.t0 + f * (s.t1 - s.t0));
    return pad2(d.getHours()) + ":" + pad2(d.getMinutes()) + ":" + pad2(d.getSeconds());
  }

  function rangeText() {
    if (exportStart === null || exportEnd === null) return "";
    var a = Math.min(exportStart, exportEnd);
    var b = Math.max(exportStart, exportEnd);
    return rangeClock(a) + " to " + rangeClock(b);
  }

  function shownRows() {
    if (view === "audio") return audios();
    if (view === "recordings") return clips();
    return [];
  }

  function countPicked(list) {
    var n = 0;
    for (var i = 0; i < list.length; i++) if (picked[list[i].id]) n++;
    return n;
  }

  function rangeFromSelection() {
    var chosen = clips().filter(function (c) { return picked[c.id]; });
    if (!chosen.length) chosen = clips().filter(function (c) { return c.id === openId; });
    var s = span();
    var spanMs = Math.max(1, s.t1 - s.t0);
    if (!chosen.length) {
      var center = playAt !== null ? (playAt - s.t0) / spanMs : 0.5;
      if (center < 0 || center > 1) center = 0.5;
      var half = (5 * 60 * 1000) / spanMs;
      exportStart = Math.max(0, center - half);
      exportEnd = Math.min(1, center + half);
      return;
    }
    var start = Infinity;
    var end = -Infinity;
    chosen.forEach(function (c) {
      var t = new Date(c.at).getTime();
      var stop = t + (Number(c.dur) || 0) * 1000;
      if (t < start) start = t;
      if (stop > end) end = stop;
    });
    exportStart = Math.max(0, Math.min(1, (start - s.t0) / spanMs));
    exportEnd = Math.max(0, Math.min(1, (end - s.t0) / spanMs));
    if (exportEnd <= exportStart) exportEnd = Math.min(1, exportStart + 1000 / spanMs);
  }

  function syncPickUi() {
    if (view !== "recordings" && view !== "audio") return;
    var shown = shownRows();
    document.querySelectorAll(".file-row[data-id]").forEach(function (row) {
      var box = row.querySelector("input[data-act='pick']");
      if (!box) return;
      var on = !!picked[row.getAttribute("data-id")];
      row.classList.toggle("is-picked", on);
      box.checked = on;
    });
    var allBox = document.querySelector("input[data-act='pick-all']");
    if (allBox) {
      var n = countPicked(shown);
      var all = shown.length > 0 && n === shown.length;
      allBox.checked = all;
      allBox.indeterminate = false;
      allBox.classList.toggle("is-some", n > 0 && !all);
    }
    var filters = document.getElementById("play-filters");
    if (!filters) return;
    var nSel = countPicked(shown);
    var del = filters.querySelector("[data-act='delete-selected']");
    var zoom = filters.querySelector(".tl-zoom");
    if (!nSel) {
      if (del) del.remove();
    } else {
      if (!del) {
        var html = btn("delete-selected", "bi-trash", "Delete " + nSel);
        if (zoom) zoom.insertAdjacentHTML("beforebegin", html);
        else filters.insertAdjacentHTML("beforeend", html);
        del = filters.querySelector("[data-act='delete-selected']");
      }
      del.innerHTML = '<i class="bi bi-trash"></i> Delete ' + nSel;
      if (zoom && del.nextElementSibling !== zoom) zoom.before(del);
    }
  }

  var lastPickAt = 0;
  var lastPickKey = "";

  function applyPickAct(act, id, shift) {
    var key = act + ":" + (id || "") + ":" + (shift ? "1" : "0");
    var now = Date.now();
    if (key === lastPickKey && now - lastPickAt < 50) return;
    lastPickAt = now;
    lastPickKey = key;
    var shown = shownRows();
    if (act === "pick-all") {
      var any = shown.some(function (c) { return picked[c.id]; });
      shown.forEach(function (c) {
        if (any) delete picked[c.id];
        else picked[c.id] = true;
      });
      pickAnchor = shown.length ? shown[0].id : null;
    } else if (shift && pickAnchor) {
      var ids = shown.map(function (c) { return c.id; });
      var from = ids.indexOf(pickAnchor);
      var to = ids.indexOf(id);
      if (from >= 0 && to >= 0) {
        var lo = Math.min(from, to);
        var hi = Math.max(from, to);
        shown.forEach(function (c) { delete picked[c.id]; });
        for (var i = lo; i <= hi; i++) picked[ids[i]] = true;
      }
    } else if (id) {
      if (picked[id]) delete picked[id];
      else picked[id] = true;
      pickAnchor = id;
    }
    finishPick();
  }

  function finishPick() {
    syncPickUi();
  }

  function paintRange() {
    var range = document.querySelector(".tl-range");
    var start = document.querySelector(".tl-handle-start");
    var end = document.querySelector(".tl-handle-end");
    if (!range || !start || !end) return;
    var a = Math.min(exportStart, exportEnd);
    var b = Math.max(exportStart, exportEnd);
    range.style.left = (a * 100) + "%";
    range.style.width = ((b - a) * 100) + "%";
    start.style.left = (a * 100) + "%";
    end.style.left = (b * 100) + "%";
    start.querySelector("span").textContent = rangeClock(a);
    end.querySelector("span").textContent = rangeClock(b);
  }

  function moveRange(ev) {
    var scroller = document.getElementById("tl-scroll");
    var tl = scroller && scroller.querySelector(".tl");
    if (!scroller || !tl || exportStart === null || exportEnd === null) return;
    var sr = scroller.getBoundingClientRect();
    var margin = 28;
    var maxScroll = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
    if (ev.clientX >= sr.right - margin) {
      scroller.scrollLeft = Math.min(maxScroll, scroller.scrollLeft + Math.max(10, ev.clientX - (sr.right - margin)));
    } else if (ev.clientX <= sr.left + margin) {
      scroller.scrollLeft = Math.max(0, scroller.scrollLeft - Math.max(10, (sr.left + margin) - ev.clientX));
    }
    var rect = tl.getBoundingClientRect();
    var x = Math.min(sr.right, Math.max(sr.left, ev.clientX));
    var f = Math.min(1, Math.max(0, (x - rect.left) / Math.max(1, rect.width)));
    var bounds = span();
    var minGap = 1000 / (bounds.t1 - bounds.t0);
    var lo = Math.min(exportStart, exportEnd);
    var hi = Math.max(exportStart, exportEnd);
    if (rangeDragging === "start") {
      if (f >= hi) {
        lo = hi;
        hi = f;
        rangeDragging = "end";
      } else {
        lo = f;
      }
    } else if (f <= lo) {
      hi = lo;
      lo = f;
      rangeDragging = "start";
    } else {
      hi = f;
    }
    if (hi - lo < minGap) {
      if (rangeDragging === "start") lo = Math.max(0, hi - minGap);
      else hi = Math.min(1, lo + minGap);
    }
    exportStart = lo;
    exportEnd = hi;
    paintRange();
  }

  function rangeLoop() {
    if (!rangeDragging || !rangeEv) {
      rangeFrame = 0;
      return;
    }
    moveRange(rangeEv);
    rangeFrame = requestAnimationFrame(rangeLoop);
  }

  function finishNote(save) {
    if (!editingNote) return;
    var id = editingNote;
    var input = document.querySelector(".file-notes.is-editing input");
    var text = input ? input.value : (noteLive !== null ? noteLive : "");
    editingNote = null;
    noteLive = null;
    noteGen++;
    if (save) {
      text = text.trim();
      if (text) labels[id] = text;
      else delete labels[id];
    }
    render();
  }

  function bindNote() {
    var input = document.querySelector(".file-notes.is-editing input");
    if (!input) return;
    var gen = ++noteGen;
    if (focusNote) {
      input.focus();
      var end = input.value.length;
      input.setSelectionRange(end, end);
      focusNote = false;
    }
    input.addEventListener("keydown", function (ev) {
      ev.stopPropagation();
      if (ev.key === "Enter") {
        ev.preventDefault();
        if (gen !== noteGen) return;
        finishNote(true);
      } else if (ev.key === "Escape") {
        ev.preventDefault();
        if (gen !== noteGen) return;
        finishNote(false);
      }
    });
    input.addEventListener("mousedown", function (ev) { ev.stopPropagation(); });
    input.addEventListener("click", function (ev) { ev.stopPropagation(); });
    input.addEventListener("blur", function () {
      setTimeout(function () {
        if (gen !== noteGen) return;
        finishNote(true);
      }, 0);
    });
  }

  function armStep() {
    if (playTimer) {
      clearInterval(playTimer);
      playTimer = null;
    }
    var shots = stills();
    playTimer = setInterval(function () {
      if (!shots.length) return;
      playIndex = (playIndex + 1) % shots.length;
      openId = shots[playIndex].id;
      playAt = new Date(shots[playIndex].at).getTime();
      placePlayhead();
      paintStage();
    }, Math.max(40, Math.round(1000 / frameRate())));
  }

  function startStep() {
    stopPlay();
    playing = true;
    playIndex = 0;
    var shots = stills();
    if (!shots.length) {
      playing = false;
      setStatus("Nothing to play.");
      return;
    }
    openId = shots[0].id;
    playAt = new Date(shots[0].at).getTime();
    paintStage();
    armStep();
  }

  document.querySelector("#page-playback .card").addEventListener("change", function (ev) {
    if (ev.target.id === "play-view") {
      view = ev.target.value;
      if (view !== "snapshots" && view !== "timelapse" && type === "timelapse") type = "all";
      if ((view === "snapshots" || view === "timelapse") && type === "continuous") type = "all";
      stopPlay();
      render();
      setStatus("");
    } else if (ev.target.id === "play-type") {
      type = ev.target.value;
      stopPlay();
      render();
    } else if (ev.target.id === "play-class") {
      cls = ev.target.value;
      stopPlay();
      render();
    } else if (ev.target.id === "play-date") {
      date = ev.target.value;
      stopPlay();
      render();
    } else if (ev.target.id === "play-speed") {
      speed = Number(ev.target.value) || 1;
    } else if (ev.target.id === "play-skip") {
      frameSkip = Math.max(0, Math.min(99, Number(ev.target.value) || 0));
    } else if (ev.target.id === "play-dataset") {
      applyDataset(ev.target.value);
    } else if (ev.target.id === "play-date-to") {
      dateTo = ev.target.value;
      stopPlay();
      render();
    }
  });

  function rowUnder(ev) {
    var nodes = document.elementsFromPoint(ev.clientX, ev.clientY);
    var i;
    for (i = 0; i < nodes.length; i++) {
      if (!nodes[i].closest) continue;
      var row = nodes[i].closest(".file-row, .file-head");
      if (!row) continue;
      var box = row.getBoundingClientRect();
      if (ev.clientY >= box.top && ev.clientY < box.bottom) return row;
    }
    return null;
  }

  function applyDrop(which, value) {
    if (which === "view") {
      view = value;
      if (view !== "snapshots" && view !== "timelapse" && type === "timelapse") type = "all";
      if ((view === "snapshots" || view === "timelapse") && type === "continuous") type = "all";
      stopPlay();
      render();
      setStatus("");
    } else if (which === "type") {
      type = value;
      stopPlay();
      render();
    } else if (which === "class") {
      cls = value;
      stopPlay();
      render();
    } else if (which === "speed") {
      speed = Number(value) || 1;
      render();
    } else if (which === "fps") {
      setFrameRate(value);
    } else if (which === "export-kind") {
      if (value === "video") {
        var frames = stills();
        setStatus("Export video would write " + date + " to " + dateTo + ", " + frames.length + " frames at " + frameRate() + " fps. This mock does not write the file.");
      } else if (value === "zip") {
        setStatus("Export zip would save " + date + " to " + dateTo + ", type " + type + ", class " + cls + ", as stills.");
      }
    }
  }

  document.querySelector("#page-playback .card").addEventListener("click", function (ev) {
    var dropItem = ev.target.closest("[data-act='drop-item']");
    var dropBtn = ev.target.closest("[data-act='drop']");
    if (dropItem) {
      ev.preventDefault();
      closeDrops();
      applyDrop(dropItem.getAttribute("data-drop"), dropItem.getAttribute("data-value"));
      return;
    }
    if (dropBtn) {
      ev.preventDefault();
      var wrap = dropBtn.closest(".mock-drop");
      var was = wrap.classList.contains("is-open");
      closeDrops();
      if (!was) {
        wrap.classList.add("is-open");
        wrap.querySelector(".mock-drop-menu").hidden = false;
        dropBtn.setAttribute("aria-expanded", "true");
      }
      return;
    }
    closeDrops();
    if (view === "recordings" || view === "audio") {
      var row = rowUnder(ev);
      var check = row && row.querySelector(":scope > .file-check");
      if (check) {
        var hit = check.getBoundingClientRect();
        if (ev.clientX >= hit.left && ev.clientX <= hit.right && ev.clientY >= hit.top && ev.clientY < hit.bottom) {
          ev.preventDefault();
          var input = check.querySelector("input");
          if (!input) return;
          applyPickAct(input.getAttribute("data-act"), input.getAttribute("data-id"), ev.shiftKey);
          return;
        }
      }
    }
    var tl = ev.target.closest(".tl");
    if (tl && usesTimeline()) return;
    var el = ev.target.closest("[data-act]");
    if (!el) return;
    var act = el.getAttribute("data-act");
    var id = el.getAttribute("data-id");
    if (act === "play-recording") {
      var still = STILLS.filter(function (s) { return s.id === id; })[0];
      if (!still) return;
      view = "recordings";
      date = dayOf(still.at);
      playAt = new Date(still.at).getTime();
      var near = clipAt(playAt);
      if (near) openId = near.id;
      stopPlay();
      render();
      return;
    }
    if (act === "view-larger") {
      var shot = STILLS.filter(function (s) { return s.id === id; })[0];
      if (!shot) return;
      document.getElementById("shot-modal-label").textContent = shot.label + " " + dayOf(shot.at) + " " + clock(shot.at);
      var shotImg = document.querySelector("#shotModal img");
      if (shotImg) shotImg.src = shot.src || "a/nostream.svg";
      var shotBox = document.getElementById("shot-box");
      if (shotBox) {
        if (shot.box) {
          shotBox.classList.remove("d-none");
          shotBox.style.cssText = boxStyle(shot.box);
          shotBox.textContent = shot.cls || "";
        } else shotBox.classList.add("d-none");
      }
      bootstrap.Modal.getOrCreateInstance(document.getElementById("shotModal")).show();
      return;
    }
    if (act === "open" && (view === "recordings" || view === "audio") && ev.detail === 2 && !ev.shiftKey && !ev.ctrlKey && !ev.metaKey) {
      ev.preventDefault();
      if (picked[id]) delete picked[id];
      else picked[id] = true;
      pickAnchor = id;
      finishPick();
      return;
    }
    if (act === "open" && (view === "recordings" || view === "audio") && (ev.shiftKey || ev.ctrlKey || ev.metaKey)) {
      ev.preventDefault();
      var rows = shownRows();
      var rowIds = rows.map(function (c) { return c.id; });
      var fromRow = rowIds.indexOf(pickAnchor);
      var toRow = rowIds.indexOf(id);
      if (ev.shiftKey && fromRow >= 0 && toRow >= 0) {
        var loRow = Math.min(fromRow, toRow);
        var hiRow = Math.max(fromRow, toRow);
        rows.forEach(function (c) { delete picked[c.id]; });
        for (var r = loRow; r <= hiRow; r++) picked[rowIds[r]] = true;
      } else {
        if (picked[id]) delete picked[id];
        else picked[id] = true;
        pickAnchor = id;
      }
      finishPick();
      return;
    }
    if (act === "open") {
      if (view === "recordings" || view === "audio") pickAnchor = id;
      openId = id;
      if (usesTimeline()) {
        var opened = null;
        if (view === "recordings") opened = CLIPS.filter(function (c) { return c.id === id; })[0];
        else if (view === "snapshots") opened = STILLS.filter(function (c) { return c.id === id; })[0];
        else opened = AUDIO.filter(function (c) { return c.id === id; })[0];
        if (opened) playAt = new Date(opened.at).getTime();
      }
      render();
      return;
    }
    if (act === "frame-back" || act === "frame-fwd") {
      stepFrames(act === "frame-back" ? -1 : 1);
      return;
    }
    if (act === "play") {
      if (playing) {
        stopPlay();
        paintStage();
        render();
        setStatus("");
        return;
      }
      if (view === "recordings") {
        startRecordingPlay();
        render();
        return;
      }
      if (view === "timelapse") {
        startStep();
        render();
        setStatus("Stepping through this range at " + frameRate() + " fps.");
        return;
      }
      playing = true;
      paintStage();
      render();
      setStatus(view === "audio" ? "Playing the audio file." : "");
      return;
    }
    if (act === "det") {
      showDet = !showDet;
      render();
      return;
    }
    if (act === "audio") {
      audioOn = !audioOn;
      render();
      return;
    }
    if (act === "motion") {
      motionBoxes = !motionBoxes;
      render();
      return;
    }
    if (act === "zoom-in" && zoom > 5) {
      zoom = zoom === 120 ? 60 : zoom === 60 ? 30 : zoom === 30 ? 15 : 5;
      render();
      return;
    }
    if (act === "zoom-out" && zoom < 120) {
      zoom = zoom === 5 ? 15 : zoom === 15 ? 30 : zoom === 30 ? 60 : 120;
      render();
      return;
    }
    if (act === "pick" || act === "pick-all") {
      ev.preventDefault();
      applyPickAct(act, id, ev.shiftKey);
      return;
    }
    if (act === "select-range") {
      rangeOn = !rangeOn;
      if (rangeOn) {
        rangeFromSelection();
        setStatus("Drag either end. Export writes " + rangeText() + ".");
      } else {
        setStatus("Select one or more recordings to export.");
      }
      render();
      return;
    }
    if (act === "notes" || act === "note-input") {
      ev.stopPropagation();
      return;
    }
    if (act === "edit-note") {
      ev.preventDefault();
      ev.stopPropagation();
      if (editingNote && editingNote !== id) {
        var prev = document.querySelector(".file-notes.is-editing input");
        var prevId = editingNote;
        var text = prev ? prev.value.trim() : (labels[prevId] || "");
        if (text) labels[prevId] = text;
        else delete labels[prevId];
        noteGen++;
        editingNote = null;
        noteLive = null;
      }
      editingNote = id;
      noteLive = labels[id] || "";
      focusNote = true;
      render();
      return;
    }
    if (act === "export") {
      if (view === "recordings" && rangeOn) {
        setStatus("Export would write " + rangeText() + ". This mock does not write the file.");
        return;
      }
      var chosen = shownRows().filter(function (c) { return picked[c.id]; });
      var fileWord = view === "audio" ? "audio file" : "recording";
      var fileWords = view === "audio" ? "audio files" : "recordings";
      if (!chosen.length) {
        setStatus("Select one or more " + fileWords + " to export.");
        return;
      }
      setStatus("Export would write " + chosen.length + " " + (chosen.length === 1 ? fileWord : fileWords) + ". This mock does not write the file.");
      return;
    }
    if (act === "export-zip") {
      setStatus("Export zip would save " + date + " to " + dateTo + ", type " + type + ", class " + cls + ", as stills.");
      return;
    }
    if (act === "export-video") {
      setStatus("Export timelapse video would write " + date + " to " + dateTo + " as one file. Export zip still writes the stills.");
      return;
    }
    if (act === "lock") {
      ev.stopPropagation();
      locked[id] = !locked[id];
      render();
      return;
    }
    if (act === "delete" || act === "delete-selected") {
      ev.stopPropagation();
      var group = shownRows().filter(function (c) { return picked[c.id]; }).map(function (c) { return c.id; });
      var targets = act === "delete-selected" || (picked[id] && group.length) ? group : [id];
      askDelete(targets);
      return;
    }
    if (act === "download") {
      ev.stopPropagation();
      setStatus("Download would save that file. This mock does not write it.");
    }
  });

  var playRoot = document.getElementById("play-root");
  playRoot.addEventListener("pointerdown", function (ev) {
    var handle = ev.target.closest(".tl-handle");
    if (handle && rangeOn && view === "recordings") {
      ev.preventDefault();
      ev.stopPropagation();
      rangeDragging = handle.getAttribute("data-edge");
      rangePointer = ev.pointerId;
      rangeEv = ev;
      try { playRoot.setPointerCapture(ev.pointerId); } catch (e) {}
      moveRange(ev);
      if (!rangeFrame) rangeFrame = requestAnimationFrame(rangeLoop);
      return;
    }
    var tl = ev.target.closest(".tl");
    if (!tl || !usesTimeline()) return;
    if (view === "recordings") armTimeline();
    ev.preventDefault();
    if (window.getSelection) {
      var sel = window.getSelection();
      if (sel) sel.removeAllRanges();
    }
    scrubbing = true;
    scrubMoved = false;
    scrubX = ev.clientX;
    scrubPointer = ev.pointerId;
    scrubEv = ev;
    try { playRoot.setPointerCapture(ev.pointerId); } catch (e) {}
    scrubTo(ev);
    if (!scrubFrame) scrubFrame = requestAnimationFrame(scrubLoop);
  });
  playRoot.addEventListener("pointermove", function (ev) {
    if (rangeDragging) {
      if (rangePointer !== null && ev.pointerId !== rangePointer) return;
      rangeEv = ev;
      moveRange(ev);
      return;
    }
    if (!scrubbing || (scrubPointer !== null && ev.pointerId !== scrubPointer)) return;
    if (Math.abs(ev.clientX - scrubX) > 4) scrubMoved = true;
    scrubEv = ev;
    scrubTo(ev);
  });
  function endRange(ev) {
    if (!rangeDragging) return;
    if (ev && rangePointer !== null && ev.pointerId !== undefined && ev.pointerId !== rangePointer) return;
    rangeDragging = null;
    rangeEv = null;
    rangePointer = null;
    if (rangeFrame) {
      cancelAnimationFrame(rangeFrame);
      rangeFrame = 0;
    }
    try {
      if (ev && playRoot.hasPointerCapture && playRoot.hasPointerCapture(ev.pointerId)) {
        playRoot.releasePointerCapture(ev.pointerId);
      }
    } catch (e) {}
    setStatus("Export range " + rangeText() + ".");
  }

  function endScrub(ev) {
    if (rangeDragging) {
      endRange(ev);
      return;
    }
    if (!scrubbing) return;
    if (ev && scrubPointer !== null && ev.pointerId !== undefined && ev.pointerId !== scrubPointer) return;
    scrubbing = false;
    scrubEv = null;
    scrubPointer = null;
    if (scrubFrame) {
      cancelAnimationFrame(scrubFrame);
      scrubFrame = 0;
    }
    try {
      if (ev && playRoot.hasPointerCapture && playRoot.hasPointerCapture(ev.pointerId)) {
        playRoot.releasePointerCapture(ev.pointerId);
      }
    } catch (e) {}
    if (playAt !== null) syncPlayingRows();
  }
  playRoot.addEventListener("pointerup", endScrub);
  playRoot.addEventListener("pointercancel", endScrub);
  playRoot.addEventListener("lostpointercapture", endScrub);
  window.addEventListener("pointerup", endScrub);
  window.addEventListener("pointercancel", endScrub);
  window.addEventListener("blur", function () { endScrub(); });

  document.addEventListener("pointerdown", function (ev) {
    if (ev.target.closest(".tl")) return;
    disarmTimeline();
  });

  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") closeDrops();
    if (!timelineArmed || playing || view !== "recordings") return;
    if (ev.target && ev.target.closest && ev.target.closest("input, textarea, select")) return;
    if (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return;
    ev.preventDefault();
    stepFrames(ev.key === "ArrowLeft" ? -1 : 1);
  });

  document.getElementById("delete-confirm").addEventListener("click", function () {
    var n = pendingDelete.length;
    pendingDelete.forEach(function (rid) {
      deleted[rid] = true;
      delete picked[rid];
    });
    pendingDelete = [];
    var modal = bootstrap.Modal.getInstance(document.getElementById("deleteModal"));
    if (modal) modal.hide();
    render();
    var audioGone = pendingWereAudio;
    setStatus(n === 1
      ? "Deleted 1 " + (audioGone ? "audio file." : "recording.")
      : "Deleted " + n + " " + (audioGone ? "audio files." : "recordings."));
  });

  fetch("local-media/index.json").then(function (res) {
    if (!res.ok) return null;
    return res.json();
  }).then(function (data) {
    if (!data || !data.clips) return;
    datasets.local = data;
    render();
  }).catch(function () {});

  render();
})();
