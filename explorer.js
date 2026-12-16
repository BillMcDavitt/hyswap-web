function explorer(record, site) {
  const days = record.map((r) => [r[1], r[2] == null ? null : Number(r[2])]);
  const first = days[0][0],
    last = days.at(-1)[0],
    byDate = new Map(days);
  const observed = days.filter((r) => r[1] != null);
  const focus = $("#focusDate"),
    limit = $("#limit"),
    direction = $("#direction"),
    output = $("#insights");
  $("#sourceGage").textContent = "Primary gage · USGS " + site;
  $("#rawSummary").textContent = $("#summary").textContent;
  $("#excel").onclick = () =>
    saveGraphic(
      dailyWorkbook([
        [
          "monitoring_location_id",
          "date",
          "discharge_cfs",
          "approval_status",
          "qualifier",
        ],
        ...record,
      ]),
      "USGS-" + site + "-daily-" + first + "-" + last + ".xlsx",
    );
  const tabs = [
    "Selected Date",
    "Period Statistics",
    "Threshold Events",
    "Compare Periods",
    "Raw Data Download",
  ];
  let tab = 0;
  const fields = ["fromA", "toA", "fromB", "toB"].map((id) => $("#" + id));
  const mid = Math.max(0, Math.floor(days.length / 2) - 1);
  const ranges = [
    [first, last],
    [first, last],
    [first, last],
    [first, days[mid][0], days[mid + 1]?.[0] || last, last],
  ];
  const format = (v, s = "") => (Number.isFinite(v) ? fmt(v) + s : "—");
  const pct = (a, b) =>
    b && Number.isFinite(a) ? format(((a - b) / b) * 100, "%") : "—";
  const card = (items) =>
    '<div class="cards">' +
    items
      .map(
        ([key, value]) =>
          "<div>" + key + "<strong>" + value + "</strong></div>",
      )
      .join("") +
    "</div>";
  const grid = (head, rows) =>
    '<div class="scroll"><table><thead><tr><th>' +
    head.join("</th><th>") +
    "</th></tr></thead><tbody>" +
    rows
      .map((row) => "<tr><td>" + row.join("</td><td>") + "</td></tr>")
      .join("") +
    "</tbody></table></div>";
  function selected() {
    const d = focus.value;
    if (!byDate.has(d)) return "Choose a date within the loaded record.";
    const q = byDate.get(d);
    if (q == null) return "No daily mean was reported for " + d + ".";
    const i = (Date.parse(d) - Date.parse(first)) / day;
    const prev = days[i - 1]?.[1];
    function average(n) {
      const values = days
        .slice(Math.max(0, i - n + 1), i + 1)
        .map((r) => r[1])
        .filter(Number.isFinite);
      return values.length === n
        ? format(values.reduce((a, b) => a + b, 0) / n)
        : "—";
    }
    const same = observed
      .filter((r) => r[0].slice(5) === d.slice(5))
      .map((r) => r[1]);
    const rank =
      (100 *
        (same.filter((x) => x < q).length +
          same.filter((x) => x === q).length / 2)) /
      same.length;
    const band =
      rank < 10 ? 0 : rank < 25 ? 1 : rank <= 75 ? 2 : rank <= 90 ? 3 : 4;
    const condition = [
      "Much below normal",
      "Below normal",
      "Normal",
      "Above normal",
      "Much above normal",
    ][band];
    const tone = ["#8d4111", "#d8811e", "#19785b", "#1975b1", "#694891"][band];
    const exceed =
      (100 * observed.filter((r) => r[1] >= q).length) / (observed.length + 1);
    return (
      '<h3 style="--tone:' +
      tone +
      '">' +
      (same.length < 10 ? "Limited history" : condition) +
      " · " +
      d +
      "</h3>" +
      card([
        ["Daily mean (ft³/s)", fmt(q)],
        ["Previous day (ft³/s)", format(prev)],
        ["Change from previous day", pct(q, prev)],
        ["7-day mean (ft³/s)", average(7)],
        ["30-day mean (ft³/s)", average(30)],
        ["Same-day median (ft³/s)", fmt(thresholds(same)[3])],
        ["Same-day percentile", fmt(rank)],
        ["Record exceedance", format(exceed, "%")],
      ]) +
      "<p>Compared with " +
      same.length +
      " observations on this calendar date, including this year. Percentile ranks use the midpoint of ties. Condition labels require 10 observations and describe the loaded record. Exceedance uses all observed days.</p><p>Trailing averages require consecutive observations through the selected date. A dash indicates missing data or an undefined change.</p>"
    );
  }
  function stats(a, b) {
    const list = [
      ["observed", "Observed days"],
      ["missing", "Missing days"],
      ["low", "Minimum"],
      ["high", "Maximum"],
      ["mean", "Mean"],
      ["median", "Median"],
      ["p10", "10th percentile"],
      ["p90", "90th percentile"],
      ["sd", "Sample standard deviation"],
      ["cv", "Coefficient of variation (%)"],
      ["min7", "Lowest 7-day mean"],
      ["max7", "Highest 7-day mean"],
      ["zero", "Zero-flow days"],
      ["volume", "Observed volume (acre-ft)"],
    ];
    const value = (s, k) =>
      format(s[k]) + (s[k + "Date"] ? " · " + s[k + "Date"] : "");
    return (
      "<p>Discharge in ft³/s. Seven-day means require complete windows. Volume covers observed days only.</p>" +
      grid(
        b
          ? ["Statistic", "Period A", "Period B", "Change from A"]
          : ["Statistic", "Value"],
        list.map(([k, title]) =>
          b
            ? [title, value(a, k), value(b, k), pct(b[k], a[k])]
            : [title, value(a, k)],
        ),
      )
    );
  }
  function events(range) {
    if (!Number.isFinite(limit.valueAsNumber)) return "Enter a flow threshold.";
    const above = direction.value === "above";
    const { events, observed, hits, annual, years } = flowEvents(
      range,
      +limit.value,
      above,
    );
    if (!observed) return "No observations in this period.";
    const longest = events.reduce(
      (a, b) => (!a || b.length > a.length ? b : a),
      null,
    );
    const head = [
      "Start",
      "End",
      "Days",
      "Peak (ft³/s)",
      "Minimum (ft³/s)",
      "Boundary",
    ];
    const rows = events.map((e) => [
      e.start,
      e.end,
      e.length,
      e.peak,
      e.min,
      e.partial ? "Open" : "Complete",
    ]);
    return (
      card([
        ["Qualifying days", fmt(hits) + " of " + fmt(observed)],
        ["Observed time", format((100 * hits) / observed, "%")],
        ["Events", fmt(events.length)],
        ["Mean duration (days)", format(hits / events.length)],
        ["Longest event (days)", format(longest?.length)],
        ["Starts per complete year", format(annual)],
      ]) +
      "<p>Consecutive days strictly " +
      direction.value +
      " " +
      fmt(+limit.value) +
      " ft³/s form one event. Missing days break events. Open events touch a gap or period boundary and may extend farther. Annual rate uses " +
      years +
      " complete calendar years.</p>" +
      (rows.length
        ? '<div class="row"><h3>Events by start date</h3><button id="eventCSV">Events CSV ↓</button></div>' +
          grid(head, rows)
        : "No qualifying events.")
    );
  }
  function refresh() {
    if (tab === 4) {
      output.replaceChildren();
      return;
    }
    if (tab === 0) {
      output.innerHTML = selected();
      return;
    }
    const values = fields.slice(0, tab === 3 ? 4 : 2).map((el) => el.value);
    ranges[tab] = values;
    const [a, b, c, d] = values;
    if (values.some((v) => !byDate.has(v)) || a > b || c > d) {
      output.textContent = "Choose dates in order within the loaded record.";
      return;
    }
    const subset = (x, y) => days.filter((r) => r[0] >= x && r[0] <= y);
    const range = subset(a, b);
    output.innerHTML =
      tab === 2
        ? events(range)
        : stats(
            periodStats(range),
            tab === 3 ? periodStats(subset(c, d)) : null,
          );
    const button = $("#eventCSV");
    if (button)
      button.onclick = () => {
        const text = [...output.querySelectorAll("tr")]
          .map((r) => [...r.cells].map((c) => c.textContent).join(","))
          .join("\r\n");
        saveGraphic(
          new Blob([text], { type: "text/csv" }),
          "USGS-" + site + "-events-" + a + "-" + b + ".csv",
        );
      };
  }
  function show(i) {
    tab = i;
    buttons.forEach((b, k) => {
      b.setAttribute("aria-selected", k === i);
      b.tabIndex = k === i ? 0 : -1;
    });
    $("#panel").setAttribute("aria-labelledby", buttons[i].id);
    $("#dateControls").hidden = i !== 0;
    $("#datesA").hidden = i === 0 || i === 4;
    $("#aLabel").textContent = i === 3 ? "Period A starts" : "Start date";
    $("#datesB").hidden = i !== 3;
    $("#thresholdControls").hidden = i !== 2;
    $("#downloadsRaw").hidden = i !== 4;
    ranges[i]?.forEach((v, k) => (fields[k].value = v));
    refresh();
  }
  const buttons = tabs.map((name, i) => {
    const button = document.createElement("button");
    button.textContent = name;
    button.id = "explore" + i;
    button.setAttribute("role", "tab");
    button.setAttribute("aria-controls", "panel");
    button.onclick = () => show(i);
    button.onkeydown = (e) => {
      const next = {
        ArrowRight: (i + 1) % 5,
        ArrowLeft: (i + 4) % 5,
        Home: 0,
        End: 4,
      }[e.key];
      if (next != null) {
        e.preventDefault();
        show(next);
        buttons[next].focus();
      }
    };
    return button;
  });
  $("#tabs").replaceChildren(...buttons);
  for (const input of [...fields, focus]) {
    input.min = first;
    input.max = last;
    input.onchange = refresh;
  }
  focus.value = observed.at(-1)[0];
  direction.value = "above";
  limit.value = thresholds(observed.map((r) => r[1]))[5];
  direction.onchange = limit.oninput = refresh;
  show(0);
  return (d) => {
    if (byDate.has(d)) {
      focus.value = d;
      show(0);
    }
  };
}
