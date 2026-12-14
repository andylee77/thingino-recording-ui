(function () {
  "use strict";

  var state = window.thinginoMock.load();

  var bits = {
    crontab: "0 * * * * /sbin/thingino-cron sample",
    onvif: "{\n  \"sample\": true\n}",
    raptor: "# streamer config\nstream0.bitrate = " + state.streams.mainKbps + "\nstream1.bitrate = " + state.streams.subKbps + "\n",
    thingino: "{\n  \"sample\": \"thingino.json\"\n}",
    dmesg: "sample dmesg line",
    logcat: "sample logcat line",
    logread: "sample logread line",
    streamer: "rmr: sample streamer log\n",
    lsmod: "sample_module  16384  0",
    netstat: "tcp  0  0  0.0.0.0:554  0.0.0.0:*  LISTEN",
    release: "NAME=Thingino\n",
    top: "sample top",
    status: "sample status",
  };

  var q = location.search.replace(/^\?/, "") || "status";
  var titles = {
    crontab: "File: crontab",
    onvif: "File: onvif.json",
    raptor: "File: raptor.conf",
    thingino: "File: thingino.json",
    dmesg: "Log: dmesg",
    logcat: "Log: logcat",
    logread: "Log: logread",
    streamer: "Log: streamer",
    lsmod: "Info: lsmod",
    netstat: "Info: netstat",
    release: "Info: os-release",
    top: "Info: top",
    status: "Info: status",
  };
  document.getElementById("info-title").textContent = titles[q] || q;
  var note = "Sample text. File: raptor.conf is the streamer config. It is not listed again under Settings.";
  if (q === "streamer") note = "Sample streamer log, in the same Log: form as the other logs.";
  document.getElementById("info-note").textContent = note;
  document.getElementById("info-body").textContent = bits[q] || "Sample.";
})();
