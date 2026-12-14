(function () {
  "use strict";

  var state = window.thinginoMock.load();
  var det = state.det;
  var METHODS = {
    move: "Any movement, on a grid over the picture.",
    base_move: "The SDK's simpler movement check.",
    persondet: "The vendor's person detector. One class: person.",
    yolo: "The classes of a model. A model method with no file stays off.",
  };

  function baseName(name) {
    return String(name).replace(/\.[^.]+$/, "").split("/").pop();
  }

  function fillModels() {
    var sel = document.getElementById("det_model");
    var list = det.models[det.source] || [];
    sel.innerHTML = "";
    if (!list.length) {
      sel.add(new Option("No model file", ""));
    }
    list.forEach(function (name) {
      var opt = new Option(name.split("/").pop(), name);
      sel.add(opt);
    });
    if (list.indexOf(det.model) !== -1) sel.value = det.model;
    else if (list.length) det.model = sel.value;
    else det.model = "";
    document.getElementById("det-custom-wrap").classList.toggle("d-none", det.source !== "custom");
  }

  function paint() {
    document.getElementById("det-algorithm-hint").textContent = METHODS[det.method] || "";
    var modelMethod = det.method === "yolo" || det.method === "persondet";
    var missing = det.method === "yolo" && !det.model;
    document.getElementById("det-no-model").classList.toggle("d-none", !missing);
    document.getElementById("det-model-note").textContent = modelMethod
      ? "The model list is the files, not only a path."
      : "This method does not use a model. The model stays on the page.";
    var picture = document.getElementById("det-picture");
    picture.querySelector("[data-layer='det']").classList.toggle("d-none", !document.getElementById("ov-det").checked);
    picture.querySelector("[data-layer='motion']").classList.toggle("d-none", !document.getElementById("ov-motion").checked);
    renderLayer();
    ["ov-det", "ov-motion"].forEach(function (id) {
      var el = document.getElementById(id);
      el.closest("label").classList.toggle("mock-off", !el.checked);
    });
  }

  function read() {
    return {
      enabled: document.getElementById("det_enabled").checked,
      method: document.getElementById("det_algorithm").value,
      sensitivity: Number(document.getElementById("det_sensitivity").value),
      cooldown: Number(document.getElementById("det_cooldown_time").value),
      hold: Number(document.getElementById("det_hold_ms").value),
      drawBoxes: document.getElementById("det_draw_boxes").checked,
      report: document.getElementById("det_report").value.trim(),
      alarm: document.getElementById("det_alarm").value.trim(),
      onvif: document.getElementById("det_onvif").checked,
      confidence: Number(document.getElementById("det_confidence").value),
      rate: Number(document.getElementById("det_rate").value),
      iou: Number(document.getElementById("det_iou").value),
      numClasses: Number(document.getElementById("det_num_classes").value),
      labels: document.getElementById("det_labels").value.trim(),
      source: document.getElementById("det_source").value,
      model: document.getElementById("det_model").value,
      customPath: document.getElementById("det_model_path").value.trim(),
      triggers: ["speaker", "white", "status"].reduce(function (out, key) {
        out[key] = {};
        ["motion", "detect", "alert"].forEach(function (trig) {
          out[key][trig] = document.getElementById("trig-" + key + "-" + trig).checked;
        });
        return out;
      }, {}),
    };
  }

  function fill() {
    document.getElementById("det_enabled").checked = !!det.enabled;
    document.getElementById("det_algorithm").value = det.method;
    document.getElementById("det_sensitivity").value = det.sensitivity;
    document.getElementById("det_cooldown_time").value = det.cooldown;
    document.getElementById("det_hold_ms").value = det.hold;
    document.getElementById("det_draw_boxes").checked = !!det.drawBoxes;
    document.getElementById("det_report").value = det.report;
    document.getElementById("det_alarm").value = det.alarm;
    document.getElementById("det_onvif").checked = !!det.onvif;
    document.getElementById("det_confidence").value = det.confidence;
    document.getElementById("det_rate").value = det.rate;
    document.getElementById("det_iou").value = det.iou;
    document.getElementById("det_num_classes").value = det.numClasses;
    document.getElementById("det_labels").value = det.labels;
    document.getElementById("det_source").value = det.source;
    document.getElementById("det_model_path").value = det.customPath || "";
    document.getElementById("det-state").textContent = det.enabled ? "on" : "off";
    fillModels();
    ["speaker", "white", "status"].forEach(function (key) {
      ["motion", "detect", "alert"].forEach(function (trig) {
        var box = document.getElementById("trig-" + key + "-" + trig);
        if (box) box.checked = !!(det.triggers[key] && det.triggers[key][trig]);
      });
    });
    paint();
  }

  var selected = -1;
  var drag = null;
  var GROUPS = [
    { kind: "zone", title: "Zones" },
    { kind: "mmask", title: "Motion mask" },
    { kind: "omask", title: "Object masks" },
  ];

  function polygons(list) {
    return Array.isArray(list) && list.length && list.every(function (r) {
      return r && Array.isArray(r.points) && r.points.length >= 3;
    });
  }

  if (!polygons(det.regions)) {
    det.regions = JSON.parse(JSON.stringify(window.thinginoMock.defaults.det.regions));
    saveRegions();
  }

  function clamp(n, lo, hi) {
    return Math.max(lo, Math.min(hi, n));
  }

  function saveRegions() {
    state.det = det;
    window.thinginoMock.save(state);
  }

  function pointsAttr(r) {
    return r.points.map(function (p) { return p.x + "," + p.y; }).join(" ");
  }

  function objectLabel(r) {
    return !r.objects || r.objects === "all" ? "All objects" : r.objects;
  }

  function classes() {
    return String(det.labels || "").split(",").map(function (s) { return s.trim(); }).filter(Boolean);
  }

  function renderLayer() {
    var svg = document.getElementById("region-svg");
    var handles = document.getElementById("region-handles");
    svg.innerHTML = "";
    handles.innerHTML = "";
    var order = det.regions.map(function (r, i) { return i; }).filter(function (i) { return i !== selected; });
    if (selected >= 0) order.push(selected);
    order.forEach(function (i) {
      var r = det.regions[i];
      var poly = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
      poly.setAttribute("points", pointsAttr(r));
      poly.setAttribute("class", r.kind + (i === selected ? " is-selected" : ""));
      poly.dataset.i = String(i);
      svg.appendChild(poly);
    });
    if (selected < 0) return;
    det.regions[selected].points.forEach(function (p, pi) {
      var handle = document.createElement("span");
      handle.className = "region-handle";
      handle.style.left = p.x + "%";
      handle.style.top = p.y + "%";
      handle.dataset.i = String(selected);
      handle.dataset.p = String(pi);
      handle.title = "Drag to move. Double-click to remove.";
      handles.appendChild(handle);
    });
  }

  function renderList() {
    var list = document.getElementById("region-list");
    list.innerHTML = "";
    GROUPS.forEach(function (group) {
      var card = document.createElement("div");
      card.className = "region-card";
      var head = document.createElement("div");
      head.className = "region-head";
      var title = document.createElement("span");
      title.textContent = group.title;
      var add = document.createElement("button");
      add.type = "button";
      add.className = "btn btn-outline-secondary region-add";
      add.title = "Add";
      add.innerHTML = '<i class="bi bi-plus-lg"></i>';
      add.addEventListener("click", function () { addRegion(group.kind); });
      head.appendChild(title);
      head.appendChild(add);
      card.appendChild(head);
      det.regions.forEach(function (r, i) {
        if (r.kind !== group.kind) return;
        var item = document.createElement("button");
        item.type = "button";
        item.className = "region-item" + (i === selected ? " is-selected" : "");
        var swatch = document.createElement("span");
        swatch.className = "region-swatch " + r.kind;
        var text = document.createElement("span");
        var name = document.createElement("span");
        name.textContent = r.name || group.title;
        text.appendChild(name);
        if (r.kind === "omask") {
          var sub = document.createElement("small");
          sub.className = "d-block text-secondary";
          sub.textContent = "(" + objectLabel(r) + ")";
          text.appendChild(sub);
        } else if (r.kind === "zone" && r.role === "alarm") {
          var alarm = document.createElement("small");
          alarm.className = "d-block text-secondary";
          alarm.textContent = "Alarm";
          text.appendChild(alarm);
        }
        item.appendChild(swatch);
        item.appendChild(text);
        item.addEventListener("click", function () {
          selected = selected === i ? -1 : i;
          renderList();
          renderLayer();
        });
        card.appendChild(item);
        if (i !== selected) return;
        var edit = document.createElement("div");
        edit.className = "region-edit";
        var nameInput = document.createElement("input");
        nameInput.type = "text";
        nameInput.className = "form-control form-control-sm";
        nameInput.value = r.name || "";
        nameInput.setAttribute("aria-label", "Name");
        nameInput.addEventListener("input", function () {
          r.name = nameInput.value;
          name.textContent = r.name || group.title;
          saveRegions();
        });
        edit.appendChild(nameInput);
        if (r.kind === "zone") {
          var role = document.createElement("select");
          role.className = "form-select form-select-sm";
          role.setAttribute("aria-label", "Zone kind");
          role.add(new Option("Detect", "detect"));
          role.add(new Option("Alarm", "alarm"));
          role.value = r.role === "alarm" ? "alarm" : "detect";
          role.addEventListener("change", function () {
            r.role = role.value;
            renderList();
            saveRegions();
          });
          edit.appendChild(role);
        }
        if (r.kind === "omask") {
          var objects = document.createElement("select");
          objects.className = "form-select form-select-sm";
          objects.setAttribute("aria-label", "Objects this mask ignores");
          objects.add(new Option("All objects", "all"));
          classes().forEach(function (name) { objects.add(new Option(name, name)); });
          objects.value = !r.objects || r.objects === "all" ? "all" : r.objects;
          objects.addEventListener("change", function () {
            r.objects = objects.value;
            renderList();
            saveRegions();
          });
          edit.appendChild(objects);
        }
        var del = document.createElement("button");
        del.type = "button";
        del.className = "btn btn-sm btn-outline-secondary";
        del.textContent = "Delete";
        del.addEventListener("click", function () {
          det.regions.splice(i, 1);
          selected = -1;
          renderList();
          renderLayer();
          saveRegions();
        });
        edit.appendChild(del);
        card.appendChild(edit);
      });
      list.appendChild(card);
    });
  }

  function addRegion(kind) {
    var n = det.regions.filter(function (r) { return r.kind === kind; }).length + 1;
    var o = (n % 5) * 7;
    var r = {
      id: kind + "-" + Date.now(),
      kind: kind,
      name: kind === "zone" ? "Zone " + n : kind === "mmask" ? "Motion mask " + n : "Object mask " + n,
      points: [
        { x: 28 + o, y: 28 + o },
        { x: 46 + o, y: 28 + o },
        { x: 46 + o, y: 46 + o },
        { x: 28 + o, y: 46 + o },
      ],
    };
    if (kind === "zone") r.role = "detect";
    if (kind === "omask") r.objects = "all";
    det.regions.push(r);
    selected = det.regions.length - 1;
    renderList();
    renderLayer();
    saveRegions();
    var input = document.querySelector(".region-edit input");
    if (input) input.focus();
  }

  function pct(ev) {
    var box = document.getElementById("det-frame").getBoundingClientRect();
    return {
      x: clamp((ev.clientX - box.left) / box.width * 100, 0, 100),
      y: clamp((ev.clientY - box.top) / box.height * 100, 0, 100),
    };
  }

  function distToSeg(p, a, b) {
    var dx = b.x - a.x;
    var dy = b.y - a.y;
    var len = dx * dx + dy * dy || 1;
    var t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / len, 0, 1);
    var x = a.x + t * dx;
    var y = a.y + t * dy;
    return Math.hypot(p.x - x, p.y - y);
  }

  function insertPoint(i, p) {
    var pts = det.regions[i].points;
    var at = 0;
    var best = Infinity;
    pts.forEach(function (a, n) {
      var d = distToSeg(p, a, pts[(n + 1) % pts.length]);
      if (d < best) {
        best = d;
        at = n + 1;
      }
    });
    pts.splice(at, 0, p);
  }

  document.getElementById("region-handles").addEventListener("pointerdown", function (ev) {
    var handle = ev.target.closest(".region-handle");
    if (!handle) return;
    ev.stopPropagation();
    ev.preventDefault();
    drag = { i: Number(handle.dataset.i), p: Number(handle.dataset.p) };
    handle.setPointerCapture(ev.pointerId);
  });
  document.getElementById("region-handles").addEventListener("pointermove", function (ev) {
    if (!drag) return;
    var p = pct(ev);
    var point = det.regions[drag.i].points[drag.p];
    point.x = p.x;
    point.y = p.y;
    var poly = document.querySelector('#region-svg polygon[data-i="' + drag.i + '"]');
    if (poly) poly.setAttribute("points", pointsAttr(det.regions[drag.i]));
    var handle = document.querySelector('.region-handle[data-p="' + drag.p + '"]');
    if (handle) {
      handle.style.left = p.x + "%";
      handle.style.top = p.y + "%";
    }
  });
  function endDrag() {
    if (!drag) return;
    drag = null;
    saveRegions();
  }
  document.getElementById("region-handles").addEventListener("pointerup", endDrag);
  document.getElementById("region-handles").addEventListener("pointercancel", endDrag);
  document.getElementById("region-handles").addEventListener("dblclick", function (ev) {
    var handle = ev.target.closest(".region-handle");
    if (!handle) return;
    var i = Number(handle.dataset.i);
    var pts = det.regions[i].points;
    if (pts.length <= 3) return;
    pts.splice(Number(handle.dataset.p), 1);
    renderLayer();
    saveRegions();
  });

  document.getElementById("region-svg").addEventListener("pointerdown", function (ev) {
    if (drag) return;
    var poly = ev.target.closest("polygon");
    if (poly && Number(poly.dataset.i) !== selected) {
      selected = Number(poly.dataset.i);
      renderList();
      renderLayer();
      return;
    }
    if (selected < 0) return;
    var p = pct(ev);
    insertPoint(selected, p);
    renderLayer();
    saveRegions();
  });

  fill();
  renderList();

  document.getElementById("det_algorithm").addEventListener("change", function (ev) {
    det.method = ev.target.value;
    paint();
  });
  document.getElementById("det_source").addEventListener("change", function (ev) {
    det.source = ev.target.value;
    fillModels();
    paint();
  });
  document.getElementById("det_model").addEventListener("change", function (ev) {
    det.model = ev.target.value;
    paint();
  });
  document.getElementById("det-picture").addEventListener("change", paint);

  document.getElementById("modelUpload").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var note = document.getElementById("upload-note");
    var modelFile = document.getElementById("modelfile").files[0];
    var namesFile = document.getElementById("namesfile").files[0];
    note.className = "text-danger d-block";
    if (!modelFile) {
      note.textContent = "Choose a model file. Nothing was stored.";
      return;
    }
    var modelExt = (modelFile.name.split(".").pop() || "").toLowerCase();
    if (modelExt !== "img" && modelExt !== "bin") {
      note.textContent = "Refused before it is stored: " + modelFile.name + " is not a .img or a .bin.";
      return;
    }
    if (!namesFile) {
      note.textContent = "Refused before it is stored: the class-names file that belongs beside " + modelFile.name + " is not in this upload.";
      return;
    }
    var namesExt = (namesFile.name.split(".").pop() || "").toLowerCase();
    if ((namesExt !== "txt" && namesExt !== "labels") || baseName(namesFile.name) !== baseName(modelFile.name)) {
      note.textContent = "Refused before it is stored: " + namesFile.name + " is not the class-names file beside " + modelFile.name + ".";
      return;
    }
    var storedName = modelFile.name;
    if (det.models.sdcard.indexOf(storedName) === -1) det.models.sdcard.push(storedName);
    det.source = "sdcard";
    det.model = storedName;
    document.getElementById("det_source").value = "sdcard";
    fillModels();
    namesFile.text().then(function (text) {
      var lines = text.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
      if (lines.length === 1 && lines[0].indexOf(",") !== -1) {
        document.getElementById("det_labels").value = lines[0];
      } else if (lines.length) {
        document.getElementById("det_labels").value = lines.join(",");
        document.getElementById("det_num_classes").value = String(lines.length);
      }
    }).catch(function () {});
    note.className = "text-secondary d-block";
    note.textContent = storedName + " is in the model list. The weights were not checked against the SoC.";
    state.det = det;
    window.thinginoMock.save(state);
    paint();
  });

  document.getElementById("det-save").addEventListener("click", function () {
    var next = read();
    var lines = [];
    Object.keys(next).forEach(function (k) {
      if (JSON.stringify(next[k]) !== JSON.stringify(det[k])) lines.push(k + ": " + JSON.stringify(det[k]) + " -> " + JSON.stringify(next[k]));
    });
    var body = document.getElementById("save-keys");
    var ok = document.getElementById("save-confirm");
    if (!lines.length) {
      body.textContent = "Nothing will change.";
      ok.disabled = true;
    } else {
      body.innerHTML = "<ul class=\"mb-0\">" + lines.map(function (line) {
        return "<li><code>" + line.replace(/[&<>]/g, "") + "</code></li>";
      }).join("") + "</ul>";
      ok.disabled = false;
    }
    ok.onclick = function () {
      if (!lines.length) return;
      Object.keys(next).forEach(function (k) { det[k] = next[k]; });
      state.det = det;
      window.thinginoMock.save(state);
      document.getElementById("det-state").textContent = det.enabled ? "on" : "off";
      bootstrap.Modal.getOrCreateInstance(document.getElementById("saveModal")).hide();
    };
    bootstrap.Modal.getOrCreateInstance(document.getElementById("saveModal")).show();
  });
})();
