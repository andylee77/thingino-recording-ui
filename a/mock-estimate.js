(function (root) {
  "use strict";

  var DAY = 86400;
  var FRAC = 0.1;

  function videoBytes(kbps, days, fraction) {
    if (!days || days <= 0) return 0;
    return (kbps * 1000 / 8) * DAY * days * fraction;
  }

  function estimate(rec, streams, timelapse) {
    var holders = [];
    function add(name, bytes) {
      if (bytes > 0) holders.push({ name: name, bytes: bytes });
    }
    ["main", "sub"].forEach(function (stream) {
      var label = stream === "main" ? "Main" : "Sub";
      var days = rec[stream];
      var kbps = stream === "main" ? streams.mainKbps : streams.subKbps;
      var still = stream === "main" ? streams.mainStill : streams.subStill;
      if (rec.enabled) {
        add(label + " continuous", videoBytes(kbps, days.continuous, 1));
        add(label + " motion", videoBytes(kbps, days.motion, FRAC));
        add(label + " detect", videoBytes(kbps, days.detect, FRAC));
        add(label + " alert", videoBytes(kbps, days.alert, FRAC));
        add(label + " snapshots", days.snapshots > 0 ? still * days.snapshots : 0);
      }
      if (days.timelapse > 0 && timelapse.intervalSec > 0) {
        add(label + " timelapse", (DAY / timelapse.intervalSec) * days.timelapse * still);
      }
    });
    var used = holders.reduce(function (sum, h) { return sum + h.bytes; }, 0);
    var cap = rec.capMiB > 0 ? rec.capMiB * 1024 * 1024 : 0;
    var free = rec.freeMiB > 0 ? rec.freeMiB * 1024 * 1024 : 0;
    var total = cap > 0 ? cap : free;
    return {
      holders: holders,
      used: used,
      total: total,
      against: cap > 0 ? "the size cap" : "free space",
      loops: total > 0 && used > total,
      fraction: FRAC,
      hasLimit: total > 0,
    };
  }

  root.thinginoEstimate = estimate;
})(typeof window !== "undefined" ? window : globalThis);
