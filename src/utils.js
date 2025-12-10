export const CLOUDFLARE_URL = "https://mis-onshore.ashishoct34.workers.dev/";
export const AR_URL = "https://ar.ashishoct34.workers.dev/";

export async function fetchFresh(url) {
    return fetch(url + "?t=" + Date.now());
}

/* Helper: auto-date parsing */
export function parseLooseDate(s) {
    if (!s) return null;
    const d = new Date(s);
    if (!isNaN(d)) return d;
    const m = String(s).match(/^(\d{1,2})[-\/](\w+)[-\/](\d{2,4})$/i);
    if (m) {
        return new Date(
            m[3].length === 2 ? "20" + m[3] : m[3],
            new Date(Date.parse(m[2] + " 1, 2000")).getMonth(),
            m[1]
        );
    }
    return null;
}

export function monthKey(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function prettyMonth(ym) {
    if (!ym) return "";
    const [y, m] = ym.split("-").map(Number);
    return new Date(y, m - 1, 1).toLocaleString(undefined, { month: "short", year: "numeric" });
}

export function fmtMoney(n) {
    return new Intl.NumberFormat().format(Math.round(n || 0));
}

export function sum(arr, key) {
    return arr.reduce((a, b) => a + (+b[key] || 0), 0);
}

export function fyLabelFromDate(date) {
    const y = date.getFullYear(), m = date.getMonth();
    return (m >= 6) ? `FY ${y}-${String((y + 1) % 100).padStart(2, "0")}`
        : `FY ${y - 1}-${String(y % 100).padStart(2, "0")}`;
}

export function prevFY(label) {
    const m = label.match(/FY\s+(\d{4})-(\d{2})/);
    if (!m) return "";
    const y = +m[1];
    return `FY ${y - 1}-${String(y).slice(2)}`;
}

export function monthsInFY(label) {
    const m = label.match(/FY\s+(\d{4})-(\d{2})/);
    if (!m) return [];
    const start = +m[1];
    const arr = [];
    for (let i = 0; i < 12; i++) {
        arr.push(monthKey(new Date(start, 6 + i, 1)));
    }
    return arr;
}

export function fyDateRange(label) {
    const m = label?.match(/FY\s+(\d{4})-(\d{2})/);
    if (!m) return null;
    const y = +m[1];
    return { start: new Date(y, 6, 1), end: new Date(y + 1, 6, 0) };
}

export function groupBy(arr, fn) {
    const out = {};
    arr.forEach(x => {
        const k = fn(x);
        (out[k] || (out[k] = [])).push(x);
    });
    return out;
}

export function inRangeYM(ym, from, to, all) {
    const ai = all.indexOf(from), bi = all.indexOf(to), i = all.indexOf(ym);
    if (ai < 0 || bi < 0 || i < 0) return false;
    const lo = Math.min(ai, bi), hi = Math.max(ai, bi);
    return i >= lo && i <= hi;
}

/* QUARTER HELPERS */
export function qIndex(ym) {
    const m = +ym.split("-")[1];
    return [3, 3, 3, 4, 4, 4, 1, 1, 1, 2, 2, 2][m - 1];
}

export function fyStartYearFromYM(ym) {
    const [y, m] = ym.split("-").map(Number);
    return m >= 7 ? y : y - 1;
}

export function qLabelFromYM(ym) {
    const q = qIndex(ym);
    const fy = fyStartYearFromYM(ym);
    return `FY ${fy}-${String((fy + 1) % 100).padStart(2, "0")} Q${q}`;
}
