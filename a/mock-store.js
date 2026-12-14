(function () {
  "use strict";

  var KEY = "thingino-recording-mock-v1";

  var defaults = {
    det: {
      enabled: false,
      method: "yolo",
      sensitivity: 3,
      cooldown: 5,
      hold: 2000,
      drawBoxes: false,
      report: "person,car",
      alarm: "",
      onvif: true,
      confidence: 45,
      rate: 2,
      iou: 45,
      numClasses: 3,
      labels: "person,car,animal",
      source: "sdcard",
      model: "yard.bin",
      models: {
        builtin: ["person-vehicle.img"],
        sdcard: ["yard.bin", "gate.img"],
        custom: ["custom/yard.bin"],
      },
      customPath: "",
      triggers: {
        speaker: { motion: false, detect: false, alert: true },
        white: { motion: true, detect: false, alert: true },
        status: { motion: false, detect: true, alert: true },
      },
      regions: [
        { id: "z1", kind: "zone", role: "detect", name: "Dog run", points: [{ x: 6, y: 40 }, { x: 34, y: 34 }, { x: 58, y: 52 }, { x: 94, y: 46 }, { x: 97, y: 90 }, { x: 10, y: 94 }] },
        { id: "z2", kind: "zone", role: "alarm", name: "Alarm zone", points: [{ x: 38, y: 16 }, { x: 64, y: 14 }, { x: 72, y: 34 }, { x: 46, y: 38 }] },
        { id: "m1", kind: "mmask", name: "Motion mask 1", points: [{ x: 20, y: 46 }, { x: 36, y: 44 }, { x: 40, y: 58 }, { x: 22, y: 62 }] },
        { id: "m2", kind: "mmask", name: "Motion mask 2", points: [{ x: 62, y: 22 }, { x: 74, y: 20 }, { x: 78, y: 32 }, { x: 64, y: 34 }] },
        { id: "o1", kind: "omask", name: "Object mask 1", objects: "all", points: [{ x: 16, y: 64 }, { x: 72, y: 58 }, { x: 90, y: 78 }, { x: 28, y: 88 }] },
      ],
    },
    rec: {
      enabled: true,
      path: "/mnt/mmcblk0p1/recordings",
      segment: 5,
      capMiB: 65536,
      freeMiB: 8192,
      floorMiB: 1024,
      clipCap: 50,
      audioInFile: true,
      separateAudio: false,
      preSec: 5,
      postDetect: 5,
      postAlert: 5,
      main: { continuous: 0, motion: 3, detect: 7, alert: 7, snapshots: 30, timelapse: 30 },
      sub: { continuous: 3, motion: 0, detect: 0, alert: 0, snapshots: 0, timelapse: 0 },
    },
    streams: { mainKbps: 2048, subKbps: 512, mainStill: 122880, subStill: 49152 },
    timelapse: { enabled: true, intervalSec: 3600, playbackFps: 4, quota: 500 },
    live: {
      mode: "motion",
      motionOn: false,
      detectOn: false,
      privacy: false,
      daynight: "auto",
      gain: 36,
      color: true,
      ircut: true,
      leds: { ir850: false, ir940: false, white: false, red: false, blue: false, green: false },
      pwm: { ir850: 0, ir940: 0, white: 0, red: 0, blue: 0, green: 0 },
      mic: true,
      speaker: true,
      listen: false,
      connected: false,
      detections: false,
      masks: false,
      stream: "0",
      zoom: "1",
    },
    ha: {
      enabled: true,
      host: "",
      port: "1883",
      username: "",
      password: "",
      client: "thingino-ha",
      ssl: false,
      deviceName: "",
      deviceModel: "Thingino Camera",
      discovery: "homeassistant",
      stateInterval: "15",
      discoveryInterval: "3600",
      availabilityInterval: "60",
      cameraInterval: "60",
      otaInterval: "21600",
      motion: true,
      detect: true,
      alert: true,
    },
  };

  function clone(v) {
    return JSON.parse(JSON.stringify(v));
  }

  function merge(base, over) {
    if (Array.isArray(base)) return Array.isArray(over) ? over : clone(base);
    if (base && typeof base === "object") {
      var out = {};
      Object.keys(base).forEach(function (k) {
        var next = over && typeof over === "object" ? over[k] : undefined;
        out[k] = merge(base[k], next);
      });
      return out;
    }
    return over === undefined ? base : over;
  }

  var previousMain = { continuous: 3, motion: 0, detect: 0, alert: 0, snapshots: 0, timelapse: 0 };
  var previousSub = { continuous: 0, motion: 7, detect: 7, alert: 14, snapshots: 3, timelapse: 2 };

  function sameDays(a, b) {
    if (!a || !b) return false;
    return ["continuous", "motion", "detect", "alert", "snapshots", "timelapse"].every(function (k) {
      return Number(a[k]) === b[k];
    });
  }

  function load() {
    var stored = null;
    try {
      stored = JSON.parse(localStorage.getItem(KEY) || "null");
    } catch (e) {
      stored = null;
    }
    var state = merge(defaults, stored);
    var replaced = false;
    if (stored && stored.rec && sameDays(stored.rec.main, previousMain) && sameDays(stored.rec.sub, previousSub)) {
      state.rec.main = clone(defaults.rec.main);
      state.rec.sub = clone(defaults.rec.sub);
      replaced = true;
    }
    if (stored && stored.rec && stored.rec.postDetect === 10 && stored.rec.postAlert === 15) {
      state.rec.postDetect = defaults.rec.postDetect;
      state.rec.postAlert = defaults.rec.postAlert;
      replaced = true;
    }
    if (stored && stored.det && stored.det.cooldown === 30) {
      state.det.cooldown = defaults.det.cooldown;
      replaced = true;
    }
    if (replaced) save(state);
    return state;
  }

  function save(state) {
    localStorage.setItem(KEY, JSON.stringify(state));
  }

  window.thinginoMock = {
    load: load,
    save: save,
    defaults: clone(defaults),
  };
})();
