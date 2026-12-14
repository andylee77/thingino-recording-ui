window.thinginoUIConfig = {
  nav: {
    brandHref: "preview.html",
    brandLogo: "a/logo.svg",
    items: [
      {
        type: "dropdown",
        id: "ddInfo",
        label: "Information",
        items: [
          { label: "File: crontab", href: "info.html?crontab", className: "mock-generic" },
          { label: "File: onvif.json", href: "info.html?onvif", className: "mock-generic" },
          { label: "File: raptor.conf", href: "info.html?raptor", className: "mock-generic" },
          { label: "File: thingino.json", href: "info.html?thingino", className: "mock-generic" },
          { label: "Log: dmesg", href: "info.html?dmesg", className: "mock-generic" },
          { label: "Log: logcat", href: "info.html?logcat", className: "mock-generic" },
          { label: "Log: logread", href: "info.html?logread", className: "mock-generic" },
          { label: "Log: streamer", href: "info.html?streamer", className: "mock-generic" },
          { label: "Info: lsmod", href: "info.html?lsmod", className: "mock-generic" },
          { label: "Info: netstat", href: "info.html?netstat", className: "mock-generic" },
          { label: "Info: os-release", href: "info.html?release", className: "mock-generic" },
          { label: "Info: top", href: "info.html?top", className: "mock-generic" },
          { label: "Info: status", href: "info.html?status", className: "mock-generic" },
          { label: "Overlay partition", href: "info-overlay.html", className: "mock-generic" },
          { label: "System usage", href: "info-usage.html", className: "mock-generic" },
          { label: "Diagnostic info", href: "info-diagnostic.html", className: "mock-generic" },
        ],
      },
      {
        type: "dropdown",
        id: "ddSettings",
        label: "Settings",
        items: [
          { label: "Admin profile", href: "config-admin.html", className: "mock-generic" },
          { label: "Audio", href: "config-audio.html", className: "mock-generic" },
          { label: "RTSP/ONVIF access", href: "config-rtsp.html", className: "mock-generic" },
          { label: "Privacy", href: "config-privacy.html", className: "mock-generic" },
          { label: "Network", href: "config-network.html", className: "mock-generic" },
          { label: "Remote logging", href: "config-syslog.html", className: "mock-generic" },
          { label: "Time", href: "config-time.html", className: "mock-generic" },
          { label: "Web Interface", href: "config-webui.html", className: "mock-generic" },
          { label: "Imager", href: "streamer-image.html" },
          { label: "Stream settings", href: "streamer-main.html" },
          { label: "OSD / Overlay", href: "streamer-osd.html" },
          { label: "Detection", href: "config-detect.html" },
          { label: "Recording", href: "config-recording.html" },
          { label: "Timelapse", href: "tool-timelapse.html" },
          { label: "PTZ Controls", href: "config-ptz.html" },
          { type: "divider" },
          { label: "Reset...", href: "reset.html", className: "mock-generic" },
        ],
      },
      {
        type: "dropdown",
        id: "ddTools",
        label: "Tools",
        items: [
          { label: "Cameras on LAN", href: "tool-cameras.html", className: "mock-generic" },
          { label: "File manager", href: "tool-file-manager.html", className: "mock-generic" },
          { label: "Network test", href: "tool-ping-trace.html", className: "mock-generic" },
          { label: "SD card", href: "tool-sdcard.html", className: "mock-generic" },
          { label: "Restart streamer", href: "tool-restart-streamer.html", className: "text-danger" },
          { type: "divider" },
          { label: "Reboot camera", href: "tool-reboot.html", className: "text-danger" },
        ],
      },
      {
        type: "dropdown",
        id: "ddServices",
        label: "Services",
        items: [
          { label: "Home Assistant", href: "config-ha.html" },
          { label: "MQTT Subscriptions", href: "tool-mqtt-sub.html" },
          { label: "Send to", href: "tool-send2.html" },
          { label: "WebTorrent Share", href: "streamer-webtorrent.html" },
        ],
      },
      {
        type: "dropdown",
        id: "ddPreview",
        label: "Preview",
        items: [
          { label: "Live", href: "preview.html" },
          { label: "Playback", href: "playback.html" },
        ],
      },
      {
        type: "dropdown",
        id: "ddHelp",
        label: "Help",
        menuClass: "dropdown-menu dropdown-menu-lg-end",
        items: [
          {
            label: "About thingino",
            href: "https://thingino.com/",
            target: "_blank",
            rel: "noreferrer noopener",
            trackActive: false,
          },
          {
            label: "Thingino Wiki",
            href: "https://github.com/themactep/thingino-firmware/wiki",
            target: "_blank",
            rel: "noreferrer noopener",
            trackActive: false,
          },
          { type: "divider" },
          { label: "Logout", href: "login.html", className: "text-danger", trackActive: false },
        ],
      },
    ],
  },
  footer: {
    host: "recording-ui",
    hostTemplate: "Connected as ${host}",
    buildInfo: "Layout mock",
  },
};

document.addEventListener("DOMContentLoaded", function () {
  setTimeout(function () {
    var btn = document.getElementById("theme-toggle");
    if (!btn || btn.dataset.mockTheme) return;
    btn.dataset.mockTheme = "1";
    btn.addEventListener("click", function (ev) {
      ev.preventDefault();
      var root = document.documentElement;
      var next = root.getAttribute("data-bs-theme") === "dark" ? "light" : "dark";
      root.setAttribute("data-bs-theme", next);
      try {
        localStorage.setItem("thingino-theme-active", next);
      } catch (e) {}
      btn.setAttribute("aria-pressed", next === "dark" ? "true" : "false");
    });
  }, 0);
});
