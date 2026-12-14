(function () {
  "use strict";

  var state = window.thinginoMock.load();
  var main = document.getElementById("stream0_bitrate");
  var sub = document.getElementById("stream1_bitrate");
  if (main && sub) {
    main.value = state.streams.mainKbps;
    sub.value = state.streams.subKbps;
    function saveRates() {
      state.streams.mainKbps = Number(main.value) || 0;
      state.streams.subKbps = Number(sub.value) || 0;
      window.thinginoMock.save(state);
    }
    main.addEventListener("change", saveRates);
    sub.addEventListener("change", saveRates);
    main.addEventListener("input", saveRates);
    sub.addEventListener("input", saveRates);
  }

  var enabled = document.getElementById("timelapseEnabled");
  var interval = document.getElementById("timelapseInterval");
  var fps = document.getElementById("timelapsePlaybackFps");
  var quota = document.getElementById("timelapseMaxMb");
  if (enabled && interval && fps && quota) {
    enabled.checked = !!state.timelapse.enabled;
    interval.value = state.timelapse.intervalSec;
    fps.value = state.timelapse.playbackFps;
    quota.value = state.timelapse.quota;
    function saveTl() {
      state.timelapse.enabled = enabled.checked;
      state.timelapse.intervalSec = Number(interval.value) || 0;
      state.timelapse.playbackFps = Number(fps.value) || 1;
      state.timelapse.quota = Number(quota.value) || 0;
      window.thinginoMock.save(state);
    }
    enabled.addEventListener("change", saveTl);
    interval.addEventListener("input", saveTl);
    fps.addEventListener("input", saveTl);
    quota.addEventListener("input", saveTl);
  }
})();
