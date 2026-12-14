(function () {
  "use strict";

  var total = 64;
  var base = {
    "0": { pixels: 0, kbps: 1, weight: 22 },
    "1": { pixels: 0, kbps: 1, weight: 8 },
  };

  function pixels(id) {
    var value = (document.getElementById(id).value || "0x0").split("x");
    return (Number(value[0]) || 0) * (Number(value[1]) || 0);
  }

  ["0", "1"].forEach(function (id) {
    base[id].pixels = pixels("stream" + id + "_resolution") || 1;
    base[id].kbps = Number(document.getElementById("stream" + id + "_bitrate").value) || 1;
  });

  function usedFor(id) {
    var scale = pixels("stream" + id + "_resolution") / base[id].pixels;
    var rate = Number(document.getElementById("stream" + id + "_bitrate").value) || 0;
    return base[id].weight * (0.65 * scale + 0.35 * (rate / base[id].kbps));
  }

  function paint() {
    var used = usedFor("0") + usedFor("1");
    document.getElementById("vmem-text").textContent = used.toFixed(1) + " of " + total.toFixed(1) + " MiB used";
    document.getElementById("vmem-used").style.width = Math.min(100, (used / total) * 100) + "%";
    document.getElementById("vmem-note").textContent = (total - used).toFixed(1) + " MiB free of the kernel's rmem reservation, as the video library counted it when the stream started. After this change, about " + used.toFixed(1) + " of " + total.toFixed(1) + " MiB (an estimate).";
  }

  ["0", "1"].forEach(function (id) {
    document.getElementById("stream" + id + "_resolution").addEventListener("change", paint);
    document.getElementById("stream" + id + "_bitrate").addEventListener("change", paint);
  });

  var preview = document.getElementById("preview-stream");
  var previewLabel = document.getElementById("stream-preview-label");
  if (preview && previewLabel) {
    preview.addEventListener("change", function () {
      previewLabel.textContent = preview.value === "1" ? "Sub stream" : "Main stream";
    });
  }

  paint();
})();
