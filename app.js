const el = (id) => document.getElementById(id);
const service = el("service"),
  start = el("start"),
  end = el("end"),
  query = el("query");
const number = (n) => n.toLocaleString("en-US");
const percent = (n) => (n == null ? "—" : n.toFixed(2) + "%");

function chart(values, color) {
  const valid = values.filter((v) => v != null);
  if (!valid.length) return "—";
  const low = Math.min(...valid),
    span = Math.max(...valid) - low;
  const points = values.map((v, i) =>
    v == null
      ? null
      : [
          values.length === 1 ? 65 : 4 + (122 * i) / (values.length - 1),
          span ? 35 - (30 * (v - low)) / span : 20,
        ],
  );
  const path = points
    .map((p, i) => (p ? (points[i - 1] ? "L" : "M") + p : ""))
    .join("");
  return `<svg aria-hidden="true" viewBox="0 0 130 40" preserveAspectRatio="none">
    <path d="${path}" stroke="${color}" fill="none" stroke-width="2" stroke-linejoin="round"/>
    ${points.map((p, i) => (p && !points[i + 1] ? `<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="${color}"/>` : "")).join("")}</svg>`;
}

function setup(data) {
  const dates = [...new Set(data.map((r) => r.date))].sort();
  const names = [...new Set(data.map((r) => r.service))].sort();
  names.forEach((name) => service.add(new Option(name, name)));
  start.min = end.min = dates[0];
  start.max = end.max = dates.at(-1);

  function render() {
    const days = dates.filter((d) => d >= start.value && d <= end.value);
    const rows = data.filter(
      (r) =>
        days.includes(r.date) &&
        (!service.value || service.value === r.service),
    );
    const total = summarize(rows);
    const daily = days.map((d) => summarize(rows.filter((r) => r.date === d)));
    const expected = days.length * (service.value ? 1 : names.length);
    el("caption").textContent = !days.length
      ? "Select a valid range within October 1–30, 2026."
      : days.length +
        " days · " +
        rows.length +
        " of " +
        expected +
        " service days reported" +
        (rows.length < expected ? " · Partial totals" : "");
    const groups = names
      .filter((n) => !service.value || service.value === n)
      .map((name) => {
        const subset = rows.filter((r) => r.service === name);
        return {
          name,
          subset,
          ...summarize(subset),
          trend: compare(subset, days),
        };
      })
      .sort(
        (a, b) => (b.trend?.delta ?? -Infinity) - (a.trend?.delta ?? -Infinity),
      );
    const top = groups[0];
    const t = top.trend;
    const cards = [
      ["Requests", "requests", "#326ee8"],
      ["Errors", "errors", "#d86433"],
      ["Error rate", "rate", "#008977"],
    ];
    el("summary").innerHTML =
      '<div class="cards">' +
      cards
        .map(
          ([title, key, color]) =>
            `<article>${title}<strong>${!rows.length ? "—" : key === "rate" ? percent(total.rate) : number(total[key])}</strong>
      ${chart(
        daily.map((d) => (d.requests ? d[key] : null)),
        color,
      )}</article>`,
        )
        .join("") +
      "</div>" +
      (t && t.delta >= 0.25
        ? `<div class="alert"><div><b>Investigate ${top.name} · error rate up ${t.delta.toFixed(2)} percentage points</b>
      <p>${percent(t.recent)} over the last ${t.width} selected days, up from ${percent(t.prior)} in the preceding ${t.width}.</p></div>
      ${service.value ? "" : '<button data-name="' + top.name + '">Inspect service →</button>'}</div>`
        : "");
    const width = Math.min(7, Math.floor(days.length / 2));
    el("change").textContent = width ? width + "d change (pp)" : "Change";
    el("bodyRows").innerHTML =
      groups
        .filter((g) => g.name.includes(query.value.trim().toLowerCase()))
        .map((g) => {
          const delta = g.trend?.delta;
          const rates = days.map(
            (day) => summarize(g.subset.filter((r) => r.date === day)).rate,
          );
          return `<tr><td><button data-name="${g.name}">${g.name}<small>${g.subset[0]?.region || "No data"}${g.subset.length < days.length ? " · incomplete" : ""}</small></button></td>
      <td>${g.requests ? number(g.requests) : "—"}</td><td>${g.requests ? number(g.errors) : "—"}</td><td>${percent(g.rate)}</td>
      <td>${chart(rates, delta >= 0.25 ? "#d86433" : "#3974cb")}</td>
      <td class="${delta >= 0.25 ? "up" : delta < 0 ? "down" : ""}">${delta == null ? "—" : (delta > 0 ? "+" : "") + delta.toFixed(2)}</td></tr>`;
        })
        .join("") || '<tr><td colspan="6">No matching services</td></tr>';
  }
  function reset() {
    start.value = start.min;
    end.value = end.max;
    service.value = query.value = "";
    render();
  }
  document.addEventListener("click", (event) => {
    const target = event.target.closest("[data-name]");
    if (target) {
      service.value = target.dataset.name;
      query.value = "";
      render();
    }
  });
  el("reset").onclick = reset;
  service.onchange =
    start.onchange =
    end.onchange =
      () => {
        query.value = "";
        render();
      };
  query.oninput = render;
  reset();
}
fetch("/api/usage")
  .then((r) => r.json())
  .then(setup)
  .catch((error) => {
    console.error(error);
    el("caption").textContent = "Could not load usage. Reload to retry.";
  });
