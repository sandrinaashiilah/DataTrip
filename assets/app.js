/* Data Trip — dashboard & sistem rekomendasi (tanpa build step, siap GitHub Pages) */
{
const D = window.WISATA_DATA;
const $ = s => document.querySelector(s);
const A = D.attrs, MODES = D.modes, ORIG = D.origins, COUNTRIES = D.countries;
const DESTS = ["Bali", "Yogyakarta", "Malang"];
const CATS = ["Alam", "Budaya & Sejarah", "Kota & Rekreasi"];
const MODE_ID = { Couples: "Pasangan", Family: "Keluarga", Friends: "Teman", Solo: "Solo", Business: "Bisnis" };
const ORIG_ID = { Domestik: "Domestik", Mancanegara: "Mancanegara", "Tidak diketahui": "Tidak diketahui" };
const BULAN = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
const BLN = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];
const DCOL = { Bali: "--bali", Yogyakarta: "--yogya", Malang: "--malang" };
const CATCOL = { "Alam": "#4F8A5B", "Budaya & Sejarah": "#C9852E", "Kota & Rekreasi": "#4E86A6" };
const ORIGCOL = { Domestik: "#C9852E", Mancanegara: "#2E6B4E", "Tidak diketahui": "#9AA59C" };
const RATECOL = ["#B83A2E", "#E07B4F", "#C8B89C", "#6FAF7F", "#2E7D4F"];
const CLCOL = ["#2E6B4E", "#C8553D", "#C9852E", "#8A9A8F", "#3F87A1"];
const CLACT = ["Objek andalan — jaga kualitasnya", "Prioritas perbaikan fasilitas & layanan", "Wisata budaya dengan kepuasan stabil",
               "Perlu evaluasi sebelum dipromosikan", "Permata tersembunyi — layak dipromosikan"];
const YEARS = []; for (let y = 2013; y <= 2022; y++) YEARS.push(y);

const nf = new Intl.NumberFormat("id-ID");
const f1 = v => v.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = v => v.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const short = n => n.replace(" - Bali", "").replace(" National Park", " NP");
const dvar = d => `var(${DCOL[d]})`;

/* ---------- warna yang sudah di-resolve (untuk Chart.js) ---------- */
const probe = document.createElement("i"); probe.style.display = "none"; document.body.appendChild(probe);
const col = v => { probe.style.color = `var(${v})`; return getComputedStyle(probe).color; };

/* ---------- state ---------- */
const S = { dest: new Set(DESTS), cat: "all", mode: "all", y0: 2013, y1: 2022, nodup: false };
const keep = (ai, y, mi, dup) => {
  const a = A[ai];
  return S.dest.has(a.dest) && (S.cat === "all" || a.cat === S.cat) && (S.mode === "all" || mi === +S.mode)
    && y >= S.y0 && y <= S.y1 && !(S.nodup && dup);
};

/* ---------- agregasi ---------- */
function aggregate(useFilter = true) {
  const at = A.map(() => ({ n: 0, sum: 0, sat: 0, dom: 0 }));
  const dest = {}; DESTS.forEach(d => dest[d] = { n: 0, sum: 0, sat: 0, rate: [0,0,0,0,0], orig: [0,0,0], cat: {} });
  const year = {}; DESTS.forEach(d => year[d] = YEARS.map(() => 0));
  const month = BLN.map(() => ({ n: 0, sat: 0 })), mode = MODES.map(() => ({ n: 0, sat: 0 }));
  let N = 0, SUM = 0, SAT = 0;
  for (const [ai, y, mo, mi, oi, ra, dup, c] of D.cube) {
    if (useFilter ? !keep(ai, y, mi, dup) : false) continue;
    const a = A[ai], s = ra >= 4 ? c : 0, t = at[ai], d = dest[a.dest];
    t.n += c; t.sum += ra * c; t.sat += s; if (oi === 0) t.dom += c;
    d.n += c; d.sum += ra * c; d.sat += s; d.rate[ra - 1] += c; d.orig[oi] += c; d.cat[a.cat] = (d.cat[a.cat] || 0) + c;
    year[a.dest][y - 2013] += c; month[mo - 1].n += c; month[mo - 1].sat += s; mode[mi].n += c; mode[mi].sat += s;
    N += c; SUM += ra * c; SAT += s;
  }
  const country = COUNTRIES.map(() => ({ n: 0, sat: 0 }));
  for (const [ai, y, ci, mi, dup, c, s] of D.cc) {
    if (useFilter && !keep(ai, y, mi, dup)) continue;
    country[ci].n += c; country[ci].sat += s;
  }
  return { at, dest, year, month, mode, country, N, SUM, SAT };
}
const FULL = aggregate(false);

/* ---------- komponen HTML ---------- */
const barRow = (label, pct, val, c, title) =>
  `<div class="br" ${title ? `title="${esc(title)}"` : ""}><span class="lb">${label}</span><span class="tr"><span class="fl" style="width:${Math.max(pct, .4)}%;--c:${c}"></span></span><span class="v">${val}</span></div>`;
const legend = (el, items) => { $(el).innerHTML = items.map(([n, c]) => `<span style="--c:${c}">${esc(n)}</span>`).join(""); };
const stackRow = (label, parts) => {
  const tot = parts.reduce((a, p) => a + p[1], 0) || 1;
  const th = narrow() ? 16 : 9;
  return `<div class="srow2"><span>${label}</span><div class="st">${parts.map(([n, v, c]) => {
    const p = v / tot * 100; return `<span style="flex-basis:${p}%;background:${c}" title="${esc(n)}: ${f1(p)}% (${nf.format(v)})">${p >= th ? f1(p) + "%" : ""}</span>`;
  }).join("")}</div></div>`;
};
const ICON = {
  trx: '<svg viewBox="0 0 40 40"><rect x="6" y="8" width="28" height="26" rx="5"/><path d="M12 26v-6M18 26v-11M24 26v-8M30 26v-13"/></svg>',
  obj: '<svg viewBox="0 0 40 40"><path d="M20 35s11-10 11-19a11 11 0 0 0-22 0c0 9 11 19 11 19Z"/><circle cx="20" cy="16" r="4"/></svg>',
  star: '<svg viewBox="0 0 40 40"><path d="m20 5 4.6 9.6 10.4 1.4-7.6 7.3 1.9 10.4L20 28.6l-9.3 5.1 1.9-10.4L5 16l10.4-1.4Z"/></svg>',
  smile: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="15"/><path d="M13.5 23.5c1.6 3 4 4.5 6.5 4.5s4.9-1.5 6.5-4.5M15 16h.01M25 16h.01" stroke-width="2.6"/></svg>',
  "Alam": '<svg viewBox="0 0 24 24"><path d="M2.5 20 9 8l4 7 2.5-4 6 9Z"/><circle cx="17" cy="5.5" r="2"/></svg>',
  "Budaya & Sejarah": '<svg viewBox="0 0 24 24"><path d="M12 2.5v2M8 9h8l-1-3H9ZM6.5 13h11L16 9H8ZM4.5 18h15l-2-5h-11ZM3 21.5h18"/></svg>',
  "Kota & Rekreasi": '<svg viewBox="0 0 24 24"><circle cx="12" cy="10" r="7"/><path d="M12 3v14M5 10h14M7 5l10 10M17 5 7 15M8 21.5l4-4.5 4 4.5"/></svg>',
  Couples: '<svg viewBox="0 0 24 24"><path d="M12 20s-8-4.8-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6.2-8 11-8 11Z"/></svg>',
  Family: '<svg viewBox="0 0 24 24"><circle cx="7" cy="6" r="2.5"/><circle cx="17" cy="6" r="2.5"/><circle cx="12" cy="12" r="2"/><path d="M3.5 20v-5a3.5 3.5 0 0 1 7 0M13.5 15a3.5 3.5 0 0 1 7 0v5M9.5 20v-2.5a2.5 2.5 0 0 1 5 0V20"/></svg>',
  Friends: '<svg viewBox="0 0 24 24"><circle cx="8" cy="8" r="3"/><circle cx="16.5" cy="9" r="2.5"/><path d="M2.5 20c.5-3.6 2.7-5.5 5.5-5.5s5 1.9 5.5 5.5M15 14.5c3 0 5.2 1.6 6 5"/></svg>',
  Solo: '<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="2.5"/><path d="M12 8v7l-3 6.5M12 15l3 6.5M8 11.5h8"/><path d="M16.5 8.5h2.5v6.5h-2.5Z"/></svg>',
  Business: '<svg viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8.5 7V5a1.5 1.5 0 0 1 1.5-1.5h4A1.5 1.5 0 0 1 15.5 5v2M3 12.5h18"/></svg>'
};

/* ---------- ilustrasi kartu destinasi ---------- */
const ART = {
  Bali: `<svg viewBox="0 0 400 430" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="gb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7B267"/><stop offset=".55" stop-color="#F48C5C"/><stop offset="1" stop-color="#C8607A"/></linearGradient><linearGradient id="sb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3FA7B5"/><stop offset="1" stop-color="#14606F"/></linearGradient></defs><rect width="400" height="430" fill="url(#gb)"/><circle cx="200" cy="225" r="62" fill="#FFE1A8"/><rect y="250" width="400" height="180" fill="url(#sb)"/><g stroke="#FFD8A0" stroke-width="3" opacity=".7" stroke-linecap="round"><path d="M150 268h100M170 284h60M120 300h60M240 300h50"/></g><g fill="#3A2C26"><path d="M70 330V250h8v-30h8v-28h8v-26h8v-22h8v-18h8v144Z"/><path d="M330 330V250h-8v-30h-8v-28h-8v-26h-8v-22h-8v-18h-8v144Z"/><rect x="40" y="326" width="320" height="12"/><path d="M0 338h400v92H0Z" fill="#2B201B"/></g><g transform="translate(372 345)"><path d="M0 0Q-6-70 6-150" stroke="#2B201B" stroke-width="7" fill="none"/><g fill="#1F3A2A"><path d="M6-150q-48-6-70 26 34-16 70-20Z"/><path d="M6-150q44-14 64 20-32-18-64-14Z"/><path d="M6-150q-20-40-52-40 30 16 50 44Z"/></g></g></svg>`,
  Yogyakarta: `<svg viewBox="0 0 400 430" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="gy" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9CC6CF"/><stop offset=".7" stop-color="#F3DDB0"/></linearGradient></defs><rect width="400" height="430" fill="url(#gy)"/><path d="M40 300 170 130q20-14 40 0l150 170Z" fill="#7C918C"/><g fill="#fff" opacity=".8"><circle cx="190" cy="108" r="18"/><circle cx="214" cy="88" r="22"/><circle cx="246" cy="74" r="15"/></g><path d="M0 300q200-40 400 0v130H0Z" fill="#5F8C5E"/><g fill="#4A3B33"><path d="M200 120l10 26h-4l8 22h-5l9 26h-6l10 30h-6l12 40H152l12-40h-6l10-30h-6l9-26h-5l8-22h-4Z"/><path d="M110 210l7 18h-3l6 16h-4l7 20h-4l9 30H98l9-30h-4l7-20h-4l6-16h-3Z"/><path d="M290 210l7 18h-3l6 16h-4l7 20h-4l9 30h-38l9-30h-4l7-20h-4l6-16h-3Z"/><rect x="70" y="292" width="260" height="14"/><rect x="50" y="306" width="300" height="12"/></g><path d="M0 330q200-26 400 0v100H0Z" fill="#3F6F48"/></svg>`,
  Malang: `<svg viewBox="0 0 400 430" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="gm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2D3E6B"/><stop offset=".6" stop-color="#C97B84"/><stop offset="1" stop-color="#F2C38F"/></linearGradient></defs><rect width="400" height="430" fill="url(#gm)"/><g fill="#fff"><circle cx="60" cy="50" r="1.6"/><circle cx="130" cy="30" r="1.2"/><circle cx="330" cy="60" r="1.5"/><circle cx="260" cy="24" r="1"/></g><path d="M170 300 290 110q10-10 20 0l120 190Z" fill="#5A6A86"/><g fill="#fff" opacity=".85"><circle cx="300" cy="92" r="12"/><circle cx="318" cy="74" r="15"/></g><path d="M-20 320q80-110 150-100 30-30 70 0 60-6 120 100Z" fill="#7B6658"/><ellipse cx="166" cy="226" rx="44" ry="11" fill="#3C2F28"/><g fill="#EDE6E0" opacity=".85"><circle cx="160" cy="205" r="14"/><circle cx="176" cy="184" r="17"/><circle cx="198" cy="166" r="12"/></g><path d="M240 320q20-70 50-74 30 4 50 74Z" fill="#8C7462"/><g stroke="#6E5A4C" stroke-width="3"><path d="M262 316l18-62M282 318l8-70M302 318l-4-68M322 318l-14-62"/></g><path d="M0 312q200-20 400 0v118H0Z" fill="#CDB394"/><path d="M0 350q200-14 400 0v80H0Z" fill="#B99B7A"/></svg>`
};
const DSUB = { Bali: "Pulau Dewata", Yogyakarta: "Kota Budaya", Malang: "Gerbang Bromo–Semeru" };

/* ---------- isi kontrol ---------- */
const opt = (v, t, sel) => `<option value="${esc(v)}"${sel ? " selected" : ""}>${esc(t)}</option>`;
const monthOpts = sel => BULAN.map((b, i) => opt(i + 1, b, i + 1 === sel)).join("");
const modeOpts = (sel, all) => (all ? opt("all", "Semua") : "") + MODES.map((m, i) => opt(i, MODE_ID[m], String(i) === String(sel))).join("");
const catOpts = (sel, all) => (all ? opt("all", "Semua") : "") + CATS.map(c => opt(c, c, c === sel)).join("");
$("#qMonth").innerHTML = monthOpts(8); $("#qMode").innerHTML = modeOpts(1); $("#qCat").innerHTML = catOpts("Alam");
$("#rMonth").innerHTML = monthOpts(8); $("#rMode").innerHTML = modeOpts(1); $("#rCat").innerHTML = catOpts("Alam");
$("#fCat").innerHTML = catOpts("all", true); $("#fMode").innerHTML = modeOpts("all", true);
$("#fY0").innerHTML = YEARS.map(y => opt(y, y, y === 2013)).join(""); $("#fY1").innerHTML = YEARS.map(y => opt(y, y, y === 2022)).join("");
$("#fDest").innerHTML = DESTS.map(d => `<button type="button" class="tg" aria-pressed="true" data-d="${d}" style="--c:${dvar(d)}">${d}</button>`).join("");
$("#chipRow").innerHTML = CATS.map(c => `<button class="chip" data-cat="${esc(c)}" aria-pressed="false"><i>${ICON[c]}</i>${esc(c)}</button>`).join("")
  + MODES.map((m, i) => `<button class="chip" data-mode="${i}" aria-pressed="false"><i>${ICON[m]}</i>${MODE_ID[m]}</button>`).join("");

/* ---------- kartu destinasi (seluruh data) ---------- */
$("#destCards").innerHTML = DESTS.map(d => {
  const x = FULL.dest[d], nObj = A.filter(a => a.dest === d).length;
  return `<button class="dcard" data-d="${d}" aria-label="Filter dashboard ke ${d}">${ART[d]}
    <span class="badge"><i>★</i> ${f2(x.sum / x.n)}</span>
    <span class="info"><span><h3>${d}</h3><p>${DSUB[d]} · ${nObj} objek · ${nf.format(x.n)} ulasan</p></span>
    <span class="val"><b>${f1(x.sat / x.n * 100)}%</b><small>wisatawan puas</small></span></span></button>`;
}).join("");

/* ---------- Chart.js ---------- */
const hasChart = typeof window.Chart !== "undefined";
const charts = {};
if (!hasChart) document.querySelectorAll(".fig").forEach(f => f.innerHTML = '<p class="empty">Grafik tidak dapat dimuat (Chart.js gagal diunduh). Periksa koneksi internet.</p>');
function chartBase() {
  Chart.defaults.font.family = '"Plus Jakarta Sans", system-ui, sans-serif';
  Chart.defaults.font.size = 12; Chart.defaults.color = col("--muted"); Chart.defaults.borderColor = col("--line");
  Chart.defaults.plugins.tooltip.titleFont = { weight: "700" };
}
function upsert(id, cfg) {
  if (!hasChart) return;
  if (charts[id]) { charts[id].data = cfg.data; charts[id].options = cfg.options; charts[id].update(); }
  else charts[id] = new Chart(document.getElementById(id), cfg);
}
const narrow = () => window.innerWidth < 520;

/* ---------- korelasi Spearman ---------- */
function rank(v) {
  const idx = v.map((x, i) => [x, i]).sort((a, b) => a[0] - b[0]), r = new Array(v.length);
  for (let i = 0; i < idx.length;) { let j = i; while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++;
    for (let k = i; k <= j; k++) r[idx[k][1]] = (i + j) / 2 + 1; i = j + 1; }
  return r;
}
function spearman(x, y) {
  if (x.length < 3) return NaN;
  const a = rank(x), b = rank(y), n = a.length, ma = a.reduce((s, v) => s + v, 0) / n, mb = b.reduce((s, v) => s + v, 0) / n;
  let num = 0, da = 0, db = 0; for (let i = 0; i < n; i++) { num += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) ** 2; db += (b[i] - mb) ** 2; }
  return num / Math.sqrt(da * db);
}

/* ---------- render dashboard ---------- */
function render() {
  const G = aggregate(), dl = DESTS.filter(d => S.dest.has(d) && G.dest[d].n > 0);
  const avgPuas = G.N ? G.SAT / G.N * 100 : 0;
  const active = A.map((a, i) => ({ ...a, i, ...G.at[i] })).filter(a => a.n > 0);

  // KPI
  $("#kpis").innerHTML = [
    [ICON.trx, nf.format(G.N), "Transaksi kunjungan", `dari ${nf.format(D.meta.users)} pengguna (seluruh data)`],
    [ICON.obj, `${active.length} objek`, `${dl.length} destinasi`, dl.join(", ") || "—"],
    [ICON.star, G.N ? f2(G.SUM / G.N) : "–", "Rata-rata rating", "skala 1–5"],
    [ICON.smile, G.N ? f1(avgPuas) + "%" : "–", "Wisatawan puas", "memberi rating 4–5"]
  ].map(([i, b, s, sm]) => `<div class="kpi">${i}<div><b>${b}</b><span>${s}</span><small>${esc(sm)}</small></div></div>`).join("");
  const fl = [];
  if (dl.length < 3) fl.push(dl.join(" + ") || "tanpa destinasi");
  if (S.cat !== "all") fl.push(S.cat);
  if (S.mode !== "all") fl.push(MODE_ID[MODES[S.mode]]);
  if (S.y0 !== 2013 || S.y1 !== 2022) fl.push(`${S.y0}–${S.y1}`);
  if (S.nodup) fl.push("tanpa kemungkinan duplikat");
  $("#kpiNote").textContent = fl.length ? "Filter aktif: " + fl.join(" · ") : "Menampilkan seluruh data 2013–2022 (52.930 transaksi).";
  document.querySelectorAll(".chip").forEach(c => {
    const on = (c.dataset.cat && c.dataset.cat === S.cat) || (c.dataset.mode && c.dataset.mode === String(S.mode));
    c.classList.toggle("on", !!on); c.setAttribute("aria-pressed", on ? "true" : "false");
  });
  if (!G.N) {
    document.querySelectorAll("#dashboard .bars,#dashboard .sat,#dashboard .dist,#dashboard .stack100").forEach(e => e.innerHTML = '<p class="empty">Tidak ada transaksi untuk kombinasi filter ini.</p>');
  }

  // RM1 — pangsa
  const shares = dl.map(d => [d, G.dest[d].n]).sort((a, b) => b[1] - a[1]);
  if (G.N) {
    $("#cShare").innerHTML = shares.map(([d, n]) => barRow(`<span class="dot" style="--c:${dvar(d)}">${d}</span>`, n / G.N * 100, `${f1(n / G.N * 100)}% <small>${nf.format(n)}</small>`, dvar(d))).join("");
    $("#tShare").textContent = `${shares[0][0]} menyumbang ${f1(shares[0][1] / G.N * 100)}% transaksi`;
  }
  // RM1 — tren
  const yIdx = YEARS.map((y, i) => i).filter(i => YEARS[i] >= S.y0 && YEARS[i] <= S.y1);
  const ytot = yIdx.map(i => dl.reduce((s, d) => s + G.year[d][i], 0));
  const peak = ytot.length ? yIdx[ytot.indexOf(Math.max(...ytot))] : 0;
  $("#tTrend").textContent = G.N ? `Puncak transaksi pada ${YEARS[peak]}, lalu turun tajam saat COVID` : "Tren transaksi per tahun";
  if (G.N && YEARS[peak] && Math.max(...ytot) > 0 && S.y1 < 2020) $("#tTrend").textContent = `Puncak transaksi pada ${YEARS[peak]}`;
  upsert("cTrend", { type: "line", data: { labels: yIdx.map(i => YEARS[i]), datasets: dl.map(d => ({
      label: d, data: yIdx.map(i => G.year[d][i]), borderColor: col(DCOL[d]), backgroundColor: col(DCOL[d]),
      tension: .3, pointRadius: 3, borderWidth: 2.5 })) },
    options: { maintainAspectRatio: false, interaction: { mode: "index", intersect: false },
      plugins: { legend: { position: "bottom", labels: { usePointStyle: true, boxWidth: 8 } },
        tooltip: { callbacks: { label: c => `${c.dataset.label}: ${nf.format(c.parsed.y)}` } } },
      scales: { y: { beginAtZero: true, ticks: { callback: v => nf.format(v), display: !narrow() } }, x: { grid: { display: false } } } } });
  // RM1 — top objek
  const top = [...active].sort((a, b) => b.n - a.n).slice(0, 10);
  if (top.length) {
    $("#cTop").innerHTML = top.map(a => barRow(esc(short(a.name)), a.n / top[0].n * 100, `${nf.format(a.n)} <small>${f1(a.n / G.N * 100)}%</small>`, dvar(a.dest), a.name)).join("");
    $("#tTop").textContent = `${short(top[0].name)} sendirian menyumbang ${f1(top[0].n / G.N * 100)}% transaksi`;
    const t5 = top.slice(0, 5).reduce((s, a) => s + a.n, 0);
    $("#cConc").innerHTML = `<div><b>${f1(t5 / G.N * 100)}%</b><span>transaksi berasal dari ${Math.min(5, top.length)} objek teratas</span></div><div><b>${nf.format(Math.round(G.N / active.length))}</b><span>rata-rata transaksi per objek (${active.length} objek)</span></div>`;
  } else $("#cConc").innerHTML = "";

  // RM2 — kepuasan
  const sat = dl.map(d => ({ d, p: G.dest[d].sat / G.dest[d].n * 100, avg: G.dest[d].sum / G.dest[d].n, n: G.dest[d].n })).sort((a, b) => b.p - a.p);
  if (sat.length) {
    $("#cSat").innerHTML = sat.map(s => `<div class="srow" style="--c:${dvar(s.d)}"><span class="nm">${s.d}</span>
      <div class="smeter" role="img" aria-label="${s.d}: ${f1(s.p)}% puas"><span class="fl" style="width:${s.p}%"></span><span class="ref" style="left:${avgPuas}%"></span><span class="t">${f1(s.p)}%</span></div>
      <span class="meta">Rata-rata rating ${f2(s.avg)} · ${nf.format(s.n)} ulasan${s.n < 1000 ? " · data sedikit, baca hati-hati" : ""}</span></div>`).join("");
    $("#tSat").textContent = sat.length > 1 ? `${sat[0].d} paling memuaskan (${f1(sat[0].p)}% puas), ${sat[sat.length - 1].d} terendah (${f1(sat[sat.length - 1].p)}%)` : `${sat[0].d}: ${f1(sat[0].p)}% wisatawan puas`;
    $("#cDist").innerHTML = sat.map(s => stackRow(s.d, G.dest[s.d].rate.map((v, i) => [`Rating ${i + 1}`, v, RATECOL[i]]))).join("");
  }
  legend("#lDist", RATECOL.map((c, i) => [`Rating ${i + 1}`, c]));

  // RM3 — scatter
  const pts = active.map(a => ({ x: a.n, y: a.sat / a.n * 100, name: a.name, dest: a.dest }));
  const rho = spearman(pts.map(p => p.x), pts.map(p => p.y));
  const xs = pts.map(p => p.x);
  upsert("cScatter", { type: "scatter", data: { datasets: [
      ...dl.map(d => ({ label: d, data: pts.filter(p => p.dest === d), backgroundColor: col(DCOL[d]), borderColor: col("--card"), borderWidth: 1.5, pointRadius: 7, pointHoverRadius: 9 })),
      { type: "line", label: "Rata-rata % puas", data: xs.length ? [{ x: Math.min(...xs) * .8, y: avgPuas }, { x: Math.max(...xs) * 1.25, y: avgPuas }] : [],
        borderColor: col("--muted"), borderDash: [5, 5], borderWidth: 1.2, pointRadius: 0 } ] },
    options: { maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { filter: c => c.raw && c.raw.name,
        callbacks: { label: c => `${short(c.raw.name)} — ${nf.format(c.raw.x)} transaksi, ${f1(c.raw.y)}% puas` } } },
      scales: { x: { type: "logarithmic", title: { display: true, text: "Jumlah transaksi (skala log)" },
          ticks: { callback: v => [10, 30, 100, 300, 1000, 3000, 10000].includes(v) ? nf.format(v) : "" } },
        y: { title: { display: !narrow(), text: "% transaksi puas" }, suggestedMin: 40, suggestedMax: 100 } } } });
  legend("#lScatter", [...dl.map(d => [d, col(DCOL[d])]), ["Garis putus-putus = rata-rata % puas", "transparent"]]);
  $("#tScatter").textContent = isNaN(rho) ? "Ramai vs puas per objek" : `Korelasi ramai–puas ρ = ${f2(rho)}: ${Math.abs(rho) < .3 ? "hampir tidak ada hubungan" : rho > 0 ? "cenderung searah" : "cenderung berlawanan"}`;
  if (pts.length >= 2) {
    const busiest = [...pts].sort((a, b) => b.x - a.x).slice(0, 8);
    const worstBusy = [...busiest].sort((a, b) => a.y - b.y)[0];
    const best = [...pts].filter(p => p.x >= 30).sort((a, b) => b.y - a.y)[0] || pts[0];
    const bestDest = sat[0], topDest = shares[0];
    const yes = Math.abs(rho) >= .3 && rho > 0;
    $("#rm3Box").innerHTML = `<h4>${yes ? "Ya, cenderung searah" : "Tidak — ramai belum tentu memuaskan"}</h4>
      <div class="big">ρ = ${f2(rho)}</div>
      <p>Korelasi Spearman antara jumlah transaksi dan % puas pada ${pts.length} objek.${topDest && bestDest && topDest[0] !== bestDest.d ? ` ${topDest[0]} paling ramai, tetapi ${bestDest.d} yang paling memuaskan.` : ""}</p>
      <ul><li><span>Ramai tapi mengecewakan: ${esc(short(worstBusy.name))}</span><b>${f1(worstBusy.y)}% puas</b></li>
      <li><span>Paling memuaskan (≥30 ulasan): ${esc(short(best.name))}</span><b>${f1(best.y)}% puas</b></li>
      <li><span>Rata-rata seluruh objek terpilih</span><b>${f1(avgPuas)}% puas</b></li></ul>`;
  } else $("#rm3Box").innerHTML = '<h4>Data terlalu sedikit</h4><p>Pilih lebih banyak destinasi atau kategori untuk melihat hubungan ramai–puas.</p>';

  // RM4 — bulanan
  const mMax = G.month.reduce((b, m, i) => m.n > G.month[b].n ? i : b, 0);
  $("#tMonth").textContent = G.N ? `Kunjungan memuncak di bulan ${BULAN[mMax]}` : "Pola kunjungan bulanan";
  upsert("cMonth", { data: { labels: BLN, datasets: [
      { type: "bar", label: "Transaksi", data: G.month.map(m => m.n), backgroundColor: G.month.map((m, i) => i === mMax ? col("--orange") : col("--forest2")), borderRadius: 6, yAxisID: "y", order: 2 },
      { type: "line", label: "% puas", data: G.month.map(m => m.n ? m.sat / m.n * 100 : null), borderColor: col("--orange-ink"), backgroundColor: col("--orange-ink"), pointRadius: 3, tension: .3, yAxisID: "y1", order: 1 } ] },
    options: { maintainAspectRatio: false, interaction: { mode: "index", intersect: false },
      plugins: { legend: { position: "bottom", labels: { usePointStyle: true, boxWidth: 8 } },
        tooltip: { callbacks: { label: c => c.dataset.yAxisID === "y1" ? `% puas: ${f1(c.parsed.y)}%` : `Transaksi: ${nf.format(c.parsed.y)}` } } },
      scales: { y: { beginAtZero: true, ticks: { callback: v => nf.format(v), display: !narrow() } },
        y1: { position: "right", min: 50, max: 100, grid: { display: false }, ticks: { callback: v => v + "%", display: !narrow() } }, x: { grid: { display: false } } } } });
  // RM4 — jenis perjalanan
  const md = MODES.map((m, i) => ({ m, ...G.mode[i] })).filter(x => x.n).sort((a, b) => b.n - a.n);
  if (md.length) {
    $("#cMode").innerHTML = md.map(x => barRow(`${MODE_ID[x.m]} <small style="color:var(--muted)">${f1(x.n / G.N * 100)}%</small>`, x.n / md[0].n * 100, `${f1(x.sat / x.n * 100)}% <small>puas</small>`, col("--forest2"), `${MODE_ID[x.m]}: ${nf.format(x.n)} transaksi`)).join("");
    $("#tMode").textContent = `${MODE_ID[md[0].m]} mendominasi (${f1(md[0].n / G.N * 100)}% transaksi)`;
  }
  // RM4 — asal
  if (G.N) {
    $("#cOrigin").innerHTML = dl.map(d => stackRow(d, ORIG.map((o, i) => [ORIG_ID[o], G.dest[d].orig[i], ORIGCOL[o]]))).join("");
    const mn = dl.reduce((s, d) => s + G.dest[d].orig[1], 0);
    const domTop = [...dl].sort((a, b) => G.dest[b].orig[0] / G.dest[b].n - G.dest[a].orig[0] / G.dest[a].n)[0];
    $("#tOrigin").textContent = `${f1(mn / G.N * 100)}% mancanegara; ${domTop} paling domestik (${f1(G.dest[domTop].orig[0] / G.dest[domTop].n * 100)}%)`;
  }
  legend("#lOrigin", ORIG.map(o => [ORIG_ID[o], ORIGCOL[o]]));
  const ctot = G.country.reduce((s, c) => s + c.n, 0);
  const cs = COUNTRIES.map((c, i) => ({ c, ...G.country[i] })).filter(x => x.n && x.c !== "Negara lain").sort((a, b) => b.n - a.n).slice(0, 10);
  if (cs.length) {
    $("#cCountry").innerHTML = cs.map(x => barRow(esc(x.c), x.n / cs[0].n * 100, `${f1(x.n / ctot * 100)}% <small>${nf.format(x.n)}</small>`, x.c === "Indonesia" ? col("--orange") : col("--forest2"), `${x.c}: ${f1(x.sat / x.n * 100)}% puas`)).join("");
    $("#tCountry").textContent = `${cs[0].c} asal wisatawan terbesar (${f1(cs[0].n / ctot * 100)}%)`;
  }
  // RM4 — kategori × destinasi
  if (G.N) {
    $("#cCatDest").innerHTML = dl.map(d => stackRow(d, CATS.map(c => [c, G.dest[d].cat[c] || 0, CATCOL[c]]))).join("");
    const lead = dl.map(d => { const c = CATS.reduce((b, k) => (G.dest[d].cat[k] || 0) > (G.dest[d].cat[b] || 0) ? k : b, CATS[0]); return `${d}: ${c} ${f1((G.dest[d].cat[c] || 0) / G.dest[d].n * 100)}%`; });
    $("#tCatDest").textContent = "Kategori dominan — " + lead.join(" · ");
  }
  legend("#lCat", CATS.map(c => [c, CATCOL[c]]));

  renderTable(active);
}

/* ---------- tabel objek ---------- */
let sortK = "n", sortAsc = false, lastRows = [];
function renderTable(rows) {
  if (rows) lastRows = rows.map(a => ({ name: a.name, dest: a.dest, cat: a.cat, cluster: a.cluster, n: a.n, avg: a.sum / a.n, puas: a.sat / a.n * 100, dom: a.dom / a.n * 100 }));
  const q = $("#tSearch").value.trim().toLowerCase();
  const r = lastRows.filter(x => !q || x.name.toLowerCase().includes(q) || x.dest.toLowerCase().includes(q))
    .sort((a, b) => { const v = typeof a[sortK] === "string" ? a[sortK].localeCompare(b[sortK]) : a[sortK] - b[sortK]; return sortAsc ? v : -v; });
  document.querySelectorAll("#objTable th").forEach(th => th.dataset.k === sortK ? th.setAttribute("aria-sort", sortAsc ? "ascending" : "descending") : th.removeAttribute("aria-sort"));
  $("#objTable tbody").innerHTML = r.length ? r.map(x => `<tr><td><b>${esc(short(x.name))}</b></td><td><span class="dot" style="--c:${dvar(x.dest)}">${x.dest}</span></td>
    <td>${esc(x.cat)}</td><td class="num">${nf.format(x.n)}</td><td class="num">${f2(x.avg)}</td><td class="num">${f1(x.puas)}%</td><td class="num">${f1(x.dom)}%</td>
    <td><span class="tag">${esc(x.cluster)}</span></td></tr>`).join("") : '<tr><td colspan="8" class="empty">Tidak ada objek yang cocok.</td></tr>';
  $("#tCount").textContent = `${r.length} objek · klik judul kolom untuk mengurutkan`;
}

/* ---------- SISTEM REKOMENDASI (bagian 14 notebook) ---------- */
const SEASONS = ["Akhir Tahun", "Libur Pertengahan Tahun", "Reguler"];
const seasonOf = m => (m === 12 || m === 1) ? 0 : (m >= 6 && m <= 8) ? 1 : 2;
const REC = (() => { // seluruh data (HAPUS_DUPLIKAT = False), sama seperti notebook
  const tot = A.map(() => ({ n: 0, s: 0 })), sim = A.map(() => SEASONS.map(() => MODES.map(() => ({ n: 0, s: 0 }))));
  let N = 0, Sx = 0;
  for (const [ai, y, mo, mi, oi, ra, dup, c] of D.cube) {
    const s = ra >= 4 ? c : 0; tot[ai].n += c; tot[ai].s += s; const t = sim[ai][seasonOf(mo)][mi]; t.n += c; t.s += s; N += c; Sx += s;
  }
  return { tot, sim, pg: Sx / N };
})();
function recommend(month, mi, cat, m = 20) {
  const si = seasonOf(month);
  const objs = A.map((a, i) => ({ ...a, i })).filter(a => a.cat === cat && REC.tot[a.i].n > 0).map(a => {
    const t = REC.tot[a.i], sm = REC.sim[a.i][si][mi];
    const po = (t.s + m * REC.pg) / (t.n + m);
    return { ...a, nAll: t.n, pAll: t.s / t.n, po, ns: sm.n, ps: sm.n ? sm.s / sm.n : null, score: (sm.s + m * po) / (sm.n + m) };
  }).sort((a, b) => b.score - a.score);
  const dests = DESTS.map(d => {
    const o = objs.filter(x => x.dest === d); if (!o.length) return null;
    const t3 = o.slice(0, 3); return { d, score: t3.reduce((s, x) => s + x.score, 0) / t3.length, nObj: o.length, objs: o };
  }).filter(Boolean).sort((a, b) => b.score - a.score);
  return { season: SEASONS[si], dests, objs };
}
function runReco(scroll) {
  const month = +$("#rMonth").value, mi = +$("#rMode").value, cat = $("#rCat").value, m = +$("#rM").value, topN = +$("#rTop").value;
  const R = recommend(month, mi, cat, m), best = R.dests[0];
  try { localStorage.setItem("jn-reco", JSON.stringify({ month, mi, cat, m, topN })); } catch (e) {}
  $("#recoOut").innerHTML = !best ? '<div class="rhead"><p>Tidak ada objek pada kategori ini.</p></div>' : `
    <div class="rhead"><p>${BULAN[month - 1]} · ${R.season} · ${MODE_ID[MODES[mi]]} · ${esc(cat)}</p>
      <h3>Rekomendasi utama: ${best.d} — ${esc(short(best.objs[0].name))} (${f1(best.objs[0].score * 100)}%)</h3></div>
    <div class="dranks">${R.dests.map((d, i) => `<div class="drank${i === 0 ? " first" : ""}" style="--c:${dvar(d.d)}"><span class="pos">Peringkat ${i + 1}</span><h4>${d.d}</h4><b>${f1(d.score * 100)}%</b><small>skor destinasi · ${d.nObj} objek ${esc(cat.toLowerCase())}</small></div>`).join("")}</div>
    <div class="olist">${R.dests.map(d => `<div class="og" style="--c:${dvar(d.d)}"><h5>${d.d}</h5>${d.objs.slice(0, topN).map(o => `
      <div class="orow"><span class="nm">${esc(short(o.name))}</span><span class="sc">${f1(o.score * 100)}%</span>
        <span class="bar"><i style="width:${o.score * 100}%"></i></span>
        <span class="det"><span>Puas wisatawan serupa: <b>${o.ps === null ? "–" : f1(o.ps * 100) + "%"}</b> (n = ${nf.format(o.ns)})</span><span>Puas umum: ${f1(o.pAll * 100)}%</span>
          <span class="tag">${esc(o.cluster)}</span>${o.ns < 30 ? '<span class="tag warn">ulasan serupa &lt; 30</span>' : ""}</span></div>`).join("")}</div>`).join("")}</div>`;
  if (scroll) $("#rekomendasi").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}

/* ---------- evaluasi, klaster, statistik ---------- */
const E = D.meta.evaluasi;
$("#cEval").innerHTML = [["Semua objek", E.semua, col("--muted")], ["3 objek terpopuler", E.populer, col("--forest2")], ["3 objek rekomendasi", E.rekom, col("--orange")]]
  .map(([l, v, c]) => barRow(l, v, f1(v) + "%", c)).join("");
$("#tEval").textContent = `Objek rekomendasi lebih sering memuaskan (${f1(E.rekom)}% vs ${f1(E.populer)}%)`;
$("#evalNote").textContent = `% puas pada data uji 2018–2019. Rekomendasi unggul atas objek terpopuler di ${E.menang} dari ${E.kombinasi} kombinasi musim × jenis perjalanan × kategori. Hanya ${nf.format(E.n_rekom)} dari ${nf.format(E.n_uji)} transaksi uji menuju objek rekomendasi, jadi persentasenya dibaca hati-hati.`;

$("#clusters").innerHTML = D.meta.clusters.map((c, k) => {
  const mem = A.map((a, i) => ({ ...a, ...FULL.at[i] })).filter(a => a.cluster === c.name).sort((a, b) => b.n - a.n);
  return `<article class="cl" style="--c:${CLCOL[k]}"><span class="ic">${k + 1}</span><h4>${esc(c.name)}</h4>
    <div class="nums"><span><b>${c.n}</b>objek</span><span><b>${f1(c.puas)}%</b>rata puas</span><span><b>${f1(c.dom)}%</b>domestik</span></div>
    <ul>${mem.map(a => `<li><span>${esc(short(a.name))}</span><span>${f1(a.sat / a.n * 100)}%</span></li>`).join("")}</ul>
    <span class="act">${CLACT[k]}</span></article>`;
}).join("");
const gem = D.meta.clusters.find(c => c.name.startsWith("Sepi & sangat"));
if (gem) {
  const mem = A.filter(a => a.cluster === gem.name).map(a => short(a.name));
  $("#gemTitle").textContent = `Sepi, tapi ${f1(gem.puas)}% wisatawan puas`;
  $("#gemText").textContent = `${mem.join(", ")} — objek Malang dengan ulasan sedikit namun kepuasan tertinggi. Sistem rekomendasi paling sering mengangkat objek-objek ini.`;
}
$("#stats").innerHTML = [[nf.format(FULL.N), "Transaksi 2013–2022"], [nf.format(D.meta.users), "Pengguna unik"], [`${A.length} · 3`, "Objek wisata · destinasi"],
  [`${nf.format(D.meta.dup)} (${f1(D.meta.dup / FULL.N * 100)}%)`, "Kemungkinan duplikat (ditandai)"]].map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join("");
$("#dupLi").textContent = `${nf.format(D.meta.dup)} kemungkinan duplikat ditandai, bukan dihapus`;
$("#heroN").textContent = nf.format(FULL.N);
$("#yr").textContent = new Date().getFullYear();

/* ---------- event ---------- */
const go = id => $(id).scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
$("#fDest").addEventListener("click", e => {
  const b = e.target.closest(".tg"); if (!b) return;
  const d = b.dataset.d; S.dest.has(d) ? S.dest.delete(d) : S.dest.add(d);
  if (!S.dest.size) S.dest.add(d); // minimal satu destinasi
  syncFilters(); render();
});
$("#fCat").addEventListener("change", e => { S.cat = e.target.value; render(); });
$("#fMode").addEventListener("change", e => { S.mode = e.target.value; render(); });
$("#fY0").addEventListener("change", e => { S.y0 = +e.target.value; if (S.y0 > S.y1) { S.y1 = S.y0; } syncFilters(); render(); });
$("#fY1").addEventListener("change", e => { S.y1 = +e.target.value; if (S.y1 < S.y0) { S.y0 = S.y1; } syncFilters(); render(); });
$("#fDup").addEventListener("change", e => { S.nodup = e.target.checked; render(); });
$("#fReset").addEventListener("click", () => { Object.assign(S, { dest: new Set(DESTS), cat: "all", mode: "all", y0: 2013, y1: 2022, nodup: false }); syncFilters(); render(); });
function syncFilters() {
  document.querySelectorAll("#fDest .tg").forEach(b => b.setAttribute("aria-pressed", S.dest.has(b.dataset.d)));
  $("#fCat").value = S.cat; $("#fMode").value = S.mode; $("#fY0").value = S.y0; $("#fY1").value = S.y1; $("#fDup").checked = S.nodup;
}
$("#destCards").addEventListener("click", e => { const c = e.target.closest(".dcard"); if (!c) return; S.dest = new Set([c.dataset.d]); syncFilters(); render(); go("#dashboard"); });
$("#chipRow").addEventListener("click", e => {
  const c = e.target.closest(".chip"); if (!c) return;
  if (c.dataset.cat) S.cat = S.cat === c.dataset.cat ? "all" : c.dataset.cat; else S.mode = S.mode === c.dataset.mode ? "all" : c.dataset.mode;
  syncFilters(); render(); go("#dashboard");
});
$("#tSearch").addEventListener("input", () => renderTable());
$("#objTable thead").addEventListener("click", e => { const th = e.target.closest("th"); if (!th) return; const k = th.dataset.k; sortAsc = sortK === k ? !sortAsc : (k === "name" || k === "dest" || k === "cat" || k === "cluster"); sortK = k; renderTable(); });
$("#recoForm").addEventListener("submit", e => { e.preventDefault(); runReco(false); });
["#rMonth", "#rMode", "#rCat", "#rTop"].forEach(id => $(id).addEventListener("change", () => runReco(false)));
$("#rM").addEventListener("input", e => { $("#rMOut").textContent = e.target.value; runReco(false); });
$("#quickForm").addEventListener("submit", e => {
  e.preventDefault(); $("#rMonth").value = $("#qMonth").value; $("#rMode").value = $("#qMode").value; $("#rCat").value = $("#qCat").value; runReco(true);
});
const menuBtn = $("#menuBtn");
menuBtn.addEventListener("click", () => { const o = $("#nav").classList.toggle("open"); menuBtn.setAttribute("aria-expanded", o); });
$("#nav").addEventListener("click", e => { if (e.target.closest("a")) { $("#nav").classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); } });
const navObs = new IntersectionObserver(es => es.forEach(en => {
  if (en.isIntersecting) document.querySelectorAll("#nav a").forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + en.target.id));
}), { rootMargin: "-45% 0px -50% 0px" });
["beranda", "destinasi", "dashboard", "rekomendasi", "klaster", "tentang"].forEach(id => navObs.observe(document.getElementById(id)));

/* tema: ikuti perubahan mode terang/gelap */
const retheme = () => { if (hasChart) chartBase(); render(); };
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", retheme);
const themeObs = new MutationObserver(retheme); themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
const layout = () => { document.documentElement.style.setProperty("--hh", $(".top").offsetHeight + "px");
  $(".scene").setAttribute("preserveAspectRatio", window.innerWidth < 860 ? "xMaxYMid slice" : "xMidYMid slice"); };
layout();
let rz; window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { layout(); render(); }, 250); });

/* ---------- mulai ---------- */
try { const p = JSON.parse(localStorage.getItem("jn-reco") || "null");
  if (p) { $("#rMonth").value = p.month; $("#rMode").value = p.mi; $("#rCat").value = p.cat; $("#rM").value = p.m; $("#rMOut").textContent = p.m; $("#rTop").value = p.topN; } } catch (e) {}
if (hasChart) chartBase();
render();
runReco(false);
}
