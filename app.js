const $ = (s) => document.querySelector(s);
const form = $("form"),
  msg = $("#msg");
const fmt = (x) =>
  Number.isFinite(x)
    ? x.toLocaleString("en-US", { maximumSignificantDigits: 5 })
    : "—";
const date = (t) => new Date(t).toISOString().slice(0, 10);
const states =
  "01Alabama|02Alaska|04Arizona|05Arkansas|06California|08Colorado|09Connecticut|10Delaware|11District of Columbia|12Florida|13Georgia|15Hawaii|16Idaho|17Illinois|18Indiana|19Iowa|20Kansas|21Kentucky|22Louisiana|23Maine|24Maryland|25Massachusetts|26Michigan|27Minnesota|28Mississippi|29Missouri|30Montana|31Nebraska|32Nevada|33New Hampshire|34New Jersey|35New Mexico|36New York|37North Carolina|38North Dakota|39Ohio|40Oklahoma|41Oregon|42Pennsylvania|72Puerto Rico|44Rhode Island|45South Carolina|46South Dakota|47Tennessee|48Texas|49Utah|50Vermont|51Virginia|53Washington|54West Virginia|55Wisconsin|56Wyoming";
const state = $("#state"),
  filter = $("#filter"),
  gage = $("#gage"),
  start = $("#start"),
  end = $("#end"),
  full = $("#full"),
  ready = $("#ready");
for (const item of states.split("|"))
  state.add(new Option(item.slice(2), item.slice(0, 2)));
state.value = "24";
let stations = [],
  selected = null,
  request = 0;
const cache = new Map();
async function records(collection, params) {
  const root =
    "https://api.waterdata.usgs.gov/ogcapi/v0/collections/" +
    collection +
    "/items?";
  let query = params + "&limit=10000&f=json";
  const rows = [],
    seen = new Set();
  while (query) {
    if (seen.has(query)) throw Error("Repeated USGS page. Retry later.");
    seen.add(query);
    const get = (url) => fetch(url, { signal: AbortSignal.timeout(60000) });
    const res = await get(root + query).catch((err) => {
      if (location.protocol === "file:" || err.name !== "TypeError") throw err;
      return get(collection + "?" + query);
    });
    if (!res.ok)
      throw Error("USGS request failed (" + res.status + "). Try again later.");
    const json = await res.json();
    for (const f of json.features) rows.push(f.properties);
    const next = json.links?.find((l) => l.rel === "next");
    query = next ? new URL(next.href, root).search.slice(1) : "";
  }
  return rows;
}
const project = $("#project");
$("#guide").onclick = () => $("#help").showModal();
function invalidate() {
  project.disabled = true;
  project.title = "Load daily flow data to save a project";
  ready.hidden = true;
  msg.textContent = "";
}
function choose(s) {
  invalidate();
  selected = s;
  $("#chosen").textContent = s
    ? s.name
    : "Select a station or enter a gage number below.";
  full.disabled = !s;
  full.checked = !!s;
  if (s) {
    gage.value = s.id;
    start.value = s.first;
    end.value = s.last;
  }
  start.readOnly = end.readOnly = !!s;
}
function render() {
  const body = $("#stations tbody");
  body.replaceChildren();
  const term = filter.value.trim().toLowerCase();
  const matches = stations.filter((s) =>
    (s.id + " " + s.name).toLowerCase().includes(term),
  );
  $("#count").textContent =
    matches.length +
    " of " +
    stations.length +
    " streamgages · Record dates may include gaps";
  for (const s of matches) {
    const row = body.insertRow(),
      radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "station";
    radio.checked = selected === s;
    radio.setAttribute("aria-label", s.id + " " + s.name);
    radio.onchange = () => choose(s);
    row.onclick = (e) => {
      if (e.target !== radio) radio.click();
    };
    row.insertCell().append(radio);
    for (const value of [s.id, s.name, s.first, s.last])
      row.insertCell().textContent = value;
  }
  $("#stations").scrollTop = 0;
}
async function load() {
  const token = ++request,
    code = state.value;
  stations = [];
  filter.value = "";
  filter.disabled = true;
  $("#retry").hidden = true;
  choose(null);
  form.reset();
  render();
  $("#count").textContent = "Finding streamgages with daily flow records…";
  try {
    if (!cache.has(code)) {
      const [sites, series] = await Promise.all([
        records(
          "monitoring-locations",
          "state_code=" +
            code +
            "&site_type_code=ST&properties=monitoring_location_name,id",
        ),
        records(
          "time-series-metadata",
          "state_name=" +
            encodeURIComponent(state.selectedOptions[0].text) +
            "&parameter_code=00060&statistic_id=00003&computation_period_identifier=Daily&properties=begin,end,monitoring_location_id",
        ),
      ]);
      const names = new Map(
        sites.map((s) => [s.id, s.monitoring_location_name]),
      );
      const list = new Map();
      for (const r of series) {
        const key = r.monitoring_location_id;
        if (
          !names.has(key) ||
          !r.begin ||
          !r.end ||
          !/^USGS-\d{8,15}$/.test(key)
        )
          continue;
        const s = list.get(key) || {
          id: key.slice(5),
          name: names.get(key),
          first: "9999",
          last: "",
        };
        if (r.begin.slice(0, 10) < s.first) s.first = r.begin.slice(0, 10);
        if (r.end.slice(0, 10) > s.last) s.last = r.end.slice(0, 10);
        list.set(key, s);
      }
      cache.set(
        code,
        [...list.values()].sort((a, b) => a.id.localeCompare(b.id)),
      );
    }
    if (token !== request) return;
    stations = cache.get(code);
    filter.disabled = false;
    render();
  } catch (e) {
    if (token === request) {
      $("#count").textContent = e.message + " You can enter a gage directly.";
      $("#retry").hidden = false;
    }
  }
}
state.onchange = $("#retry").onclick = load;
filter.oninput = render;
gage.oninput = () => {
  choose(null);
  const r = $("#stations :checked");
  if (r) r.checked = false;
};
full.onchange = () => {
  if (full.checked) choose(selected);
  else start.readOnly = end.readOnly = false;
};
form.oninput = invalidate;
const day = 86400000;
function prepare(data, id, first, last, example = false) {
  if (!data.size) throw Error("No daily mean discharge found for this period.");
  const a = +first.slice(0, 4),
    c = +last.slice(0, 4);
  const lines = [
    "monitoring_location_id,date,discharge_cfs,approval_status,qualifier",
  ];
  const flows = new Map();
  let total = 0;
  for (let y = a; y <= c; y++) {
    for (let t = Date.UTC(y, 0); t < Date.UTC(y + 1, 0); t += day) {
      const d = date(t);
      if (d < first || d > last) continue;
      total++;
      const p = data.get(d);
      if (p) {
        flows.set(d, +p.value);
      }
      const quote = (v) => '"' + String(v ?? "").replaceAll('"', '""') + '"';
      lines.push(
        [
          "USGS-" + id,
          d,
          p?.value ?? "",
          quote(p ? p.approval_status : "Missing"),
          quote(p?.qualifier),
        ].join(","),
      );
    }
  }
  $("#summary").textContent =
    "USGS " +
    id +
    " · " +
    first +
    " to " +
    last +
    " · " +
    flows.size.toLocaleString() +
    " daily means (ft³/s) · " +
    (total - flows.size) +
    " missing days left blank";
  $("#raw").onclick = () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([lines.join("\r\n")], { type: "text/csv" }),
    );
    link.download = "USGS-" + id + "-daily-" + first + "-" + last + ".csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  };
  project.disabled = false;
  project.title = "Download daily data and analysis settings";
  project.onclick = () => {
    const payload = {
      format: "HYSWAP Web 1",
      csv: lines.join("\r\n"),
      example,
      settings: Object.fromEntries(settings.map((el) => [el.id, el.value])),
    };
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(payload)], { type: "application/json" }),
    );
    link.download = "HYSWAP-Web-" + id + ".json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  };
  ready.hidden = false;

  msg.textContent = example
    ? "Saved Potomac example · 2000–2023"
    : "Daily mean discharge · May include provisional observations";
  analyze([...flows], id);
  ready.scrollIntoView();
}
form.onsubmit = async (e) => {
  e.preventDefault();
  invalidate();
  const id = gage.value,
    first = start.value,
    last = end.value;
  if (first > last || last > date(Date.now()))
    return (msg.textContent = "Enter dates in order through today.");
  const controls = [
    ...form.elements,
    state,
    $("#open"),
    $("#example"),
    $("#retry"),
  ];
  full.disabled = true;
  controls.forEach((el) => (el.disabled = true));
  $("#stations").inert = true;
  const data = new Map();
  try {
    for (let y = +first.slice(0, 4); y <= +last.slice(0, 4); y += 24) {
      const from = y === +first.slice(0, 4) ? first : y + "-01-01",
        to = y + 23 >= +last.slice(0, 4) ? last : y + 23 + "-12-31";
      msg.textContent = "Getting daily flows · " + from + " to " + to;
      const rows = await records(
        "daily",
        "monitoring_location_id=USGS-" +
          id +
          "&parameter_code=00060&statistic_id=00003&datetime=" +
          from +
          "/" +
          to,
      );
      for (const p of rows) {
        if (
          p.value == null ||
          !String(p.value).trim() ||
          !Number.isFinite(+p.value)
        )
          continue;
        if (data.has(p.time) || p.unit_of_measure !== "ft^3/s")
          throw Error("Ambiguous daily series or unsupported units.");
        data.set(p.time, p);
      }
    }
    prepare(data, id, first, last);
  } catch (err) {
    msg.textContent = err.message;
  } finally {
    full.disabled = !selected;
    controls.forEach((el) => (el.disabled = false));
    $("#stations").inert = false;
  }
};
$("#example").onclick = () => {
  choose(null);
  form.reset();
  gage.value = "01646500";
  start.value = "2000-01-01";
  end.value = "2023-12-31";
  const r = $("#stations :checked");
  if (r) r.checked = false;
  prepare(
    new Map(
      sample.map((value, i) => [date(Date.UTC(2000, 0, i + 1)), { value }]),
    ),
    gage.value,
    start.value,
    end.value,
    true,
  );
};
load();
$("#open").onclick = () => $("#file").click();
$("#file").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  e.target.value = "";
  try {
    const invalid = Error(
      "Choose an unmodified daily input CSV exported by this app.",
    );
    if (file.size > 12000000) throw invalid;
    let content = await file.text(),
      saved;
    if (content.trimStart().startsWith("{")) {
      saved = JSON.parse(content);
      if (
        saved.format !== "HYSWAP Web 1" ||
        typeof saved.csv !== "string" ||
        typeof saved.settings !== "object" ||
        !saved.settings
      )
        throw Error("Invalid HYSWAP Web project.");
      content = saved.csv;
    }
    const lines = content.trim().split(/\r?\n/);
    if (
      lines.shift() !==
        "monitoring_location_id,date,discharge_cfs,approval_status,qualifier" ||
      !lines.length
    )
      throw invalid;
    let id, first, last;
    const data = new Map();
    for (const line of lines) {
      const match =
        /^USGS-(\d{8,15}),(\d{4}-\d\d-\d\d),([^,]*),"([^"]*)","([^"]*)"$/.exec(
          line,
        );
      if (!match) throw invalid;
      const [, site, d, value, approval_status, qualifier] = match;
      if (
        d < "1800-01-01" ||
        !Number.isFinite(Date.parse(d)) ||
        date(Date.parse(d)) !== d ||
        (id && site !== id) ||
        (last && Date.parse(d) - Date.parse(last) !== day)
      )
        throw invalid;
      id = site;
      first ??= d;
      last = d;
      if (value) {
        if (
          !/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(value) ||
          !Number.isFinite(+value) ||
          /^[\s=+@-]/.test(approval_status) ||
          /^[\s=+@-]/.test(qualifier)
        )
          throw invalid;
        data.set(d, { value, approval_status, qualifier });
      }
    }
    if (!data.size) throw invalid;
    gage.value = id;
    gage.oninput();
    start.value = first;
    end.value = last;
    prepare(data, id, first, last, saved?.example === true);
    if (saved) {
      for (const el of settings) {
        const value = saved.settings[el.id];
        if (
          typeof value === "string" &&
          (el.tagName !== "SELECT" ||
            [...el.options].some((o) => o.value === value))
        )
          el.value = value;
      }
      renderAnalysis();
      msg.textContent = "Project opened from this device.";
    } else msg.textContent = "Saved daily input loaded from this device.";
  } catch (err) {
    msg.textContent = err.message;
  }
};
const settings = ["view", "year", "basis", "area", "query"].map((id) =>
  $("#" + id),
);
const [view, year, basis, area, query] = settings;
let renderAnalysis;
const label = (x) => (x == null ? "—" : typeof x === "number" ? fmt(x) : x);
function analyze(entries, id) {
  const values = entries.map((r) => r[1]),
    p = thresholds(values);
  $("#river").textContent =
    id === "01646500"
      ? "Potomac River near Washington, DC"
      : selected?.id === id
        ? selected.name
        : "USGS " + id;
  $("#metrics").innerHTML = [
    "Minimum",
    "10th percentile",
    "Median",
    "90th percentile",
    "Maximum",
  ]
    .map(
      (name, i) =>
        "<div>" +
        name +
        " · ft³/s<strong>" +
        fmt([Math.min(...values), p[1], p[3], p[5], Math.max(...values)][i]) +
        "</strong></div>",
    )
    .join("");
  year.replaceChildren(
    ...[...new Set(entries.map(([d]) => d.slice(0, 4)))]
      .reverse()
      .map((y) => new Option(y, y)),
  );
  view.value = "duration";
  area.value = "";
  query.value = p[3];
  basis.value = "1";
  renderAnalysis = () => {
    const mode = view.value;
    for (const [key, match] of Object.entries({
      year: "daily",
      basis: "cum",
      area: "runoff",
      query: "duration",
    }))
      $("#" + key + "Box").hidden = mode !== match;
    let rows = entries,
      head = ["Date", "Flow (ft³/s)"],
      note = "Observed daily mean discharge. Gaps indicate missing days.";
    if (mode === "duration") {
      rows = duration(values);
      head = ["Exceedance (%)", "Flow (ft³/s)", "Days ≥ flow"];
      const n = values.filter((x) => x >= +query.value).length;
      note =
        query.value === ""
          ? "Enter a flow to calculate its exceedance probability."
          : fmt(n) +
            " of " +
            fmt(values.length) +
            " observed days reached or exceeded " +
            fmt(+query.value) +
            " ft³/s. Weibull exceedance probability is " +
            fmt((100 * n) / (values.length + 1)) +
            "%.";
    } else if (mode === "fixed") {
      rows = levels.map((v, i) => [v, p[i]]);
      head = ["Percentile", "Flow (ft³/s)"];
      note =
        "Weibull percentile thresholds for all observed days in the selected period.";
    } else if (mode === "daily") {
      rows = seasonal(entries, year.value);
      head = ["Month-day", year.value, ...levels.map((v) => "P" + v), "Years"];
      note =
        "Daily flow (ft³/s) · Orange shows " +
        year.value +
        ". Teal shows the historical median and lighter lines show the 10th and 90th percentiles, including the selected year.";
    } else if (mode === "cum") {
      rows = cumulative(entries, basis.value === "10");
      rows.forEach((r) => (r[2] = String(r[2])));
      head = ["Date", "Volume (acre-ft)", "Year ending"];
      note =
        "Cumulative observed volume resets each " +
        (basis.value === "10" ? "October" : "January") +
        " 1. Missing days and partial years can distort totals.";
    } else if (mode === "runoff") {
      head = ["Date", "Runoff (mm/day)", "Flow (ft³/s)"];
      rows =
        +area.value > 0
          ? entries.map(([d, q]) => [d, runoff(q, +area.value), q])
          : [];
      note = rows.length
        ? "Daily mean discharge expressed as a depth over the drainage basin."
        : "Enter the drainage area upstream of this gage in square kilometers.";
    } else if (mode === "raster") {
      note =
        "Daily flows by calendar year. Each column represents one day. White cells indicate missing or non-calendar days.";
    }
    $("#note").textContent = note;
    $("#export").disabled = !rows.length;
    $("#export").onclick = () => {
      const link = document.createElement("a");
      link.download = "USGS-" + id + "-" + mode + ".csv";
      link.href = URL.createObjectURL(
        new Blob([[head, ...rows].map((r) => r.join(",")).join("\r\n")], {
          type: "text/csv;charset=utf-8",
        }),
      );
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    };
    let page = 0;
    const table = () => {
      $("#results table").innerHTML =
        "<thead><tr><th>" +
        head.join("</th><th>") +
        "</th></tr></thead><tbody>" +
        rows
          .slice(page, page + 50)
          .map(
            (r) => "<tr><td>" + r.map(label).join("</td><td>") + "</td></tr>",
          )
          .join("") +
        "</tbody>";
      $("#results").scrollTop = 0;
      $("#paging").hidden = rows.length <= 50;
      $("#position").textContent =
        page +
        1 +
        "–" +
        Math.min(page + 50, rows.length) +
        " of " +
        rows.length;
      $("#prev").disabled = !page;
      $("#next").disabled = page + 50 >= rows.length;
    };
    $("#prev").onclick = () => {
      page -= 50;
      table();
    };
    $("#next").onclick = () => {
      page += 50;
      table();
    };
    table();
    $("#readout").hidden = $("#results").hidden = !rows.length;
    $("#chart").replaceChildren();
    if (rows.length) draw(rows, mode, head, p);
  };
  settings.forEach((el) => (el.onchange = renderAnalysis));
  renderAnalysis();
}
const monthNames = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const doy = (md) => (Date.parse("2000-" + md) - Date.UTC(2000, 0, 1)) / day;
function draw(rows, mode, head, p) {
  const chart = $("#chart"),
    out = $("#readout");
  const points = rows.map((r) =>
    mode === "daily"
      ? doy(r[0])
      : typeof r[0] === "number"
        ? r[0]
        : Date.parse(r[0]) / day,
  );
  const report = (i) => {
    out.textContent = head
      .map((h, k) => h + "  " + label(rows[i][k]))
      .join("   ·   ");
  };
  report(0);
  const text = (x, y, v, anchor = "middle") =>
    '<text x="' +
    x +
    '" y="' +
    y +
    '" text-anchor="' +
    anchor +
    '" fill="#486470" font-size="13">' +
    v +
    "</text>";
  let svg = "",
    height = 328,
    hover;
  if (mode === "raster") {
    const first = +rows[0][0].slice(0, 4),
      last = +rows.at(-1)[0].slice(0, 4),
      years = last - first + 1;
    const h = Math.max(5, Math.min(24, 450 / years));
    height = years * h + 80;
    const colors = [
      "#b64a27",
      "#edac65",
      "#e6dcbc",
      "#9ed3bf",
      "#278d96",
      "#16486b",
    ];
    const cuts = [p[1], p[2], p[3], p[4], p[5]];
    const paths = colors.map(() => []),
      lookup = new Map();
    rows.forEach(([d, q], i) => {
      const x = doy(d.slice(5)),
        y = +d.slice(0, 4) - first;
      paths[cuts.filter((v) => q >= v).length].push(
        "M" + (80 + 2.5 * x) + " " + (32 + y * h) + "h2.5v" + h + "h-2.5Z",
      );
      lookup.set(y * 366 + x, i);
    });
    paths.forEach((a, i) => {
      svg +=
        '<path fill="' +
        colors[i] +
        '" d="' +
        a.join("") +
        '"/><rect x="' +
        (80 + i * 153) +
        '" y="' +
        (height - 28) +
        '" width="17" height="12" fill="' +
        colors[i] +
        '"/>' +
        text(
          104 + i * 153,
          height - 17,
          ["< P10", "P10–25", "P25–50", "P50–75", "P75–90", "≥ P90"][i].replace(
            "<",
            "&lt;",
          ),
          "start",
        );
    });
    for (let i = 0; i < years; i += Math.ceil(17 / h))
      svg += text(70, 36 + (i + 0.5) * h, first + i, "end");
    monthNames.forEach((m, i) => (svg += text(116 + i * 76, 21, m)));
    hover = (x, y) => {
      const col = Math.floor((x - 80) / 2.5),
        row = Math.floor((y - 32) / h);
      if (col < 0 || col >= 366 || row < 0 || row >= years) return;
      const i = lookup.get(row * 366 + col);
      if (i === undefined) out.textContent = "No observation";
      else report(i);
    };
  } else {
    const cols = mode === "daily" ? [3, 7, 5, 1] : [1];
    const vals = rows
      .flatMap((r) => cols.map((c) => r[c]))
      .filter(Number.isFinite);
    const low = Math.min(0, ...vals),
      high = Math.max(0, ...vals) || 1;
    const numeric = ["duration", "fixed"].includes(mode);
    const a = numeric || mode === "daily" ? 0 : points[0],
      b = numeric ? 100 : mode === "daily" ? 365 : points.at(-1);
    const X = (v) => (a === b ? 540 : 95 + (890 * (v - a)) / (b - a)),
      Y = (v) => 270 - (240 * (v - low)) / (high - low);
    for (let i = 0; i <= 5; i++) {
      const v = low + ((high - low) * i) / 5;
      svg +=
        '<path stroke="#dbe6e5" d="M95 ' +
        Y(v) +
        'H985"/>' +
        text(85, Y(v) + 4, fmt(v), "end");
    }
    const ticks = mode === "daily" ? 11 : numeric ? 10 : Math.min(7, b - a);
    for (let i = 0; i <= ticks; i++) {
      const v = Math.round(a + ((b - a) * i) / (ticks || 1));
      svg += text(
        X(v),
        294,
        mode === "daily" ? monthNames[i] : numeric ? v : date(v * day),
      );
    }
    svg +=
      text(95, 17, mode === "daily" ? "Flow (ft³/s)" : head[1], "start") +
      text(540, 322, head[0]);
    cols.forEach((c, j) => {
      const color =
        mode === "daily"
          ? ["#9fcac7", "#9fcac7", "#087972", "#cf592e"][j]
          : "#087972";
      let path = "",
        prev = -1;
      rows.forEach((r, i) => {
        if (r[c] === null) return;
        const gap =
          prev < 0 ||
          (!numeric && points[i] - points[prev] > 1) ||
          (mode === "cum" && r[2] !== rows[prev][2]);
        const pos = X(points[i]).toFixed(2) + " " + Y(r[c]).toFixed(2);
        path += (gap ? "M" : "L") + pos;
        if (gap) path += "h0.01";
        prev = i;
      });
      svg +=
        '<path fill="none" stroke="' +
        color +
        '" stroke-width="' +
        (rows.length < 10 ? 3 : 1.6) +
        '" stroke-linecap="round" d="' +
        path +
        '"/>';
      if (rows.length < 15)
        rows.forEach((r, i) => {
          if (r[c] != null)
            svg +=
              '<circle cx="' +
              X(points[i]) +
              '" cy="' +
              Y(r[c]) +
              '" r="4" fill="' +
              color +
              '"/>';
        });
    });
    svg += '<path id="cursor" stroke="#617980" stroke-dasharray="4 4"/>';
    hover = (x) => {
      let l = 0,
        r = points.length - 1;
      while (l < r) {
        const m = (l + r) >> 1;
        if (x > (X(points[m]) + X(points[m + 1])) / 2) l = m + 1;
        else r = m;
      }
      $("#cursor").setAttribute("d", "M" + X(points[l]) + " 28V270");
      report(l);
    };
  }
  chart.innerHTML =
    '<svg role="img" aria-label="' +
    view.selectedOptions[0].text +
    ' — data in table below" viewBox="0 0 1040 ' +
    height +
    '">' +
    svg +
    "</svg>";
  chart.onpointermove = (e) => {
    const box = chart.firstChild.getBoundingClientRect();
    hover(
      ((e.clientX - box.left) * 1040) / box.width,
      ((e.clientY - box.top) * height) / box.height,
    );
  };
}
