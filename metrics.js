function summarize(rows) {
  let requests = 0,
    errors = 0;
  for (const row of rows) {
    requests += row.requests;
    errors += row.errors;
  }
  return {
    requests,
    errors,
    rate: requests ? (errors * 100) / requests : null,
  };
}

function compare(rows, dates) {
  const width = Math.min(7, Math.floor(dates.length / 2));
  if (!width) return null;
  const windowRate = (days) => {
    const subset = rows.filter((r) => days.includes(r.date));
    return subset.length === width ? summarize(subset).rate : null;
  };
  const recent = windowRate(dates.slice(-width));
  const prior = windowRate(dates.slice(-2 * width, -width));
  return recent == null || prior == null
    ? null
    : { width, recent, prior, delta: recent - prior };
}
if (typeof module !== "undefined") module.exports = { summarize, compare };
