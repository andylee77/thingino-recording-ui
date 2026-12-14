(function () {
  "use strict";

  var state = window.thinginoMock.load();

  function setDot(id, on, configured) {
    var dot = document.getElementById(id);
    dot.className = "mock-lamp ms-2";
    if (!on) return;
    dot.classList.add(configured ? "on-green" : "on-amber");
  }

  function paint() {
    var detectOn = document.getElementById("ha_enable_detect").checked;
    var alertOn = document.getElementById("ha_enable_alert").checked;
    var report = (state.det.report || "").trim();
    var alarm = (state.det.alarm || "").trim();
    setDot("ha-detect-dot", detectOn, !!report);
    setDot("ha-alert-dot", alertOn, !!alarm);
    document.getElementById("ha-detect-note").textContent = report
      ? "Class set: " + report + "."
      : "The class set is empty.";
    document.getElementById("ha-alert-note").textContent = alarm
      ? "Class set: " + alarm + "."
      : "The class set is empty.";
  }

  document.getElementById("ha_enable_detect").checked = !!state.ha.detect;
  document.getElementById("ha_enable_alert").checked = !!state.ha.alert;
  document.getElementById("ha_enable_motion").checked = state.ha.motion !== false;
  paint();

  document.getElementById("haForm").addEventListener("change", function (ev) {
    if (ev.target.id === "ha_enable_detect") state.ha.detect = ev.target.checked;
    if (ev.target.id === "ha_enable_alert") state.ha.alert = ev.target.checked;
    if (ev.target.id === "ha_enable_motion") state.ha.motion = ev.target.checked;
    window.thinginoMock.save(state);
    paint();
  });

  var ssl = document.getElementById("ha_mqtt_use_ssl");
  var skip = document.getElementById("ha_mqtt_tls_skip_verify_row");
  function sslRow() {
    skip.classList.toggle("d-none", !ssl.checked);
  }
  ssl.addEventListener("change", sslRow);
  sslRow();
})();
