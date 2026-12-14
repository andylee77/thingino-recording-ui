(function () {
  "use strict";

  var KINDS = ["continuous", "motion", "detect", "alert", "snapshots", "timelapse"];
  var saved = window.thinginoMock.load();

  function num(id) {
    var n = Number(document.getElementById(id).value);
    return Number.isFinite(n) ? n : 0;
  }

  function readRec() {
    var rec = JSON.parse(JSON.stringify(saved.rec));
    rec.enabled = document.getElementById("rec_enabled").checked;
    rec.path = document.getElementById("rec_path").value;
    rec.segment = num("rec_segment");
    rec.capMiB = num("rec_cap");
    rec.freeMiB = num("rec_free");
    rec.floorMiB = num("rec_floor");
    rec.clipCap = num("rec_clip");
    rec.audioInFile = document.getElementById("rec_audio").checked;
    rec.separateAudio = document.getElementById("rec_separate").checked;
    rec.preSec = num("rec_pre");
    rec.postDetect = num("rec_post_detect");
    rec.postAlert = num("rec_post_alert");
    ["main", "sub"].forEach(function (stream) {
      KINDS.forEach(function (kind) {
        rec[stream][kind] = num(stream + "_" + kind);
      });
    });
    return rec;
  }

  function fill(rec) {
    document.getElementById("rec_enabled").checked = !!rec.enabled;
    document.getElementById("rec_path").value = rec.path;
    document.getElementById("rec_segment").value = rec.segment;
    document.getElementById("rec_cap").value = rec.capMiB;
    document.getElementById("rec_free").value = rec.freeMiB;
    document.getElementById("rec_floor").value = rec.floorMiB;
    document.getElementById("rec_clip").value = rec.clipCap;
    document.getElementById("rec_audio").checked = !!rec.audioInFile;
    document.getElementById("rec_separate").checked = !!rec.separateAudio;
    document.getElementById("rec_pre").value = rec.preSec;
    document.getElementById("rec_post_detect").value = rec.postDetect;
    document.getElementById("rec_post_alert").value = rec.postAlert;
    document.getElementById("rec_post_motion").value = saved.det.cooldown;
    ["main", "sub"].forEach(function (stream) {
      KINDS.forEach(function (kind) {
        document.getElementById(stream + "_" + kind).value = rec[stream][kind];
      });
    });
  }

  function mib(bytes) {
    return (bytes / (1024 * 1024)).toFixed(1);
  }

  function paint() {
    ["main", "sub"].forEach(function (stream) {
      KINDS.forEach(function (kind) {
        var input = document.getElementById(stream + "_" + kind);
        var off = (Number(input.value) || 0) <= 0;
        input.closest(".kind").classList.toggle("kind-off", off);
      });
    });
    var rec = readRec();
    var est = window.thinginoEstimate(rec, saved.streams, saved.timelapse);
    document.getElementById("vmem-text").textContent = est.hasLimit
      ? mib(est.used) + " of " + mib(est.total) + " MiB"
      : mib(est.used) + " MiB";
    var bar = document.getElementById("vmem-used");
    var pct = est.hasLimit ? Math.min(100, (est.used / est.total) * 100) : 0;
    bar.style.width = pct + "%";
    bar.classList.toggle("bg-info", !est.loops);
    bar.classList.toggle("bg-warning", est.loops);
    bar.parentElement.setAttribute("aria-valuenow", String(Math.round(est.used)));
    bar.parentElement.setAttribute("aria-valuemax", String(Math.round(est.total || est.used)));
    var rows = est.holders.map(function (h) {
      return "<tr><td>" + h.name + '</td><td class="text-end text-nowrap">' + mib(h.bytes) + " MiB</td></tr>";
    }).join("");
    document.getElementById("vmem-holders-body").innerHTML = rows ||
      '<tr><td class="text-secondary">No kind is counted.</td><td></td></tr>';
    var note = "Continuous uses that stream's bitrate times its days. Motion, detect, and alert use " +
      Math.round(est.fraction * 100) + "% of the day until the card has a real day. Snapshots use a still's size times the days. Timelapse uses the interval, a still's size, and its days. ";
    note += "Main " + saved.streams.mainKbps + " kbps, sub " + saved.streams.subKbps +
      " kbps. Stills " + Math.round(saved.streams.mainStill / 1024) + " KiB and " +
      Math.round(saved.streams.subStill / 1024) + " KiB. Timelapse every " + saved.timelapse.intervalSec + " s. ";
    if (!rec.enabled) note += "Recording is off, so continuous, motion, detect, alert, and snapshots are not counted. Timelapse still is. ";
    if (!est.hasLimit) note += "The cap is 0 and free space is 0, so there is nothing to measure against.";
    else if (est.loops) note += "It loops. Oldest continuous goes first, then motion, then detection, then alert.";
    else note += "It fits in " + est.against + ".";
    document.getElementById("vmem-note").textContent = note;
  }

  function diffs(a, b, path, out) {
    if (Array.isArray(a) || Array.isArray(b)) {
      if (JSON.stringify(a) !== JSON.stringify(b)) out.push(path);
      return;
    }
    if (a && typeof a === "object") {
      Object.keys(a).forEach(function (k) {
        diffs(a[k], b ? b[k] : undefined, path ? path + "." + k : k, out);
      });
      return;
    }
    if (a !== b) out.push(path + ": " + a + " -> " + b);
  }

  fill(saved.rec);
  paint();
  document.getElementById("recForm").addEventListener("input", paint);
  document.getElementById("recForm").addEventListener("change", paint);

  document.getElementById("rec-save").addEventListener("click", function () {
    var next = readRec();
    var list = [];
    diffs(saved.rec, next, "recording", list);
    var body = document.getElementById("save-keys");
    var ok = document.getElementById("save-confirm");
    if (!list.length) {
      body.textContent = "Nothing will change.";
      ok.disabled = true;
    } else {
      body.innerHTML = "<ul class=\"mb-0\">" + list.map(function (line) {
        return "<li><code>" + line.replace(/[&<>]/g, "") + "</code></li>";
      }).join("") + "</ul>";
      ok.disabled = false;
    }
    ok.onclick = function () {
      if (!list.length) return;
      saved.rec = next;
      saved.live.mic = next.audioInFile;
      window.thinginoMock.save(saved);
      bootstrap.Modal.getOrCreateInstance(document.getElementById("saveModal")).hide();
    };
    bootstrap.Modal.getOrCreateInstance(document.getElementById("saveModal")).show();
  });
})();
