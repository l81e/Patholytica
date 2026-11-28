(function () {
  const $ = (s) => document.querySelector(s);

  // ── Status overlay (also used for errors) ──
  function showStatus(msg, opts) {
    opts = opts || {};
    $("#statusText").textContent = msg;
    $("#statusSpin").style.display = opts.error ? "none" : "block";
    const logEl = $("#statusLog");
    if (opts.log && opts.log.length) {
      logEl.textContent = opts.log.join("\n");
      logEl.style.display = "block";
    } else {
      logEl.style.display = "none";
    }
    $("#retryBtn").style.display = opts.retry ? "block" : "none";
    $("#status").classList.remove("hidden");
  }
  function hideStatus() { $("#status").classList.add("hidden"); }

  // Show any unexpected script error on screen instead of failing silently
  window.addEventListener("error", (e) => {
    if (!$("#status").classList.contains("hidden")) {
      showStatus("Something went wrong in the page script.", { error: true, log: [String(e.message || e)] });
    }
  });

  if (!window.d3) {
    showStatus("The map library (d3) couldn't be loaded. Check your connection or any ad/content blocker.", { error: true });
    return;
  }

  const svg = d3.select("#map");
  const tooltip = $("#tooltip");
  const hintEl = $("#hint");
  const HINT_DEFAULT = "Drag to move · Pinch or scroll to zoom · Tap a region";

  // ISO3 | ISO2 | Name   (no Israel, no Antarctica)
  const COUNTRY_DATA = `AFG|AF|Afghanistan
ALB|AL|Albania
DZA|DZ|Algeria
AND|AD|Andorra
AGO|AO|Angola
ATG|AG|Antigua and Barbuda
ARG|AR|Argentina
ARM|AM|Armenia
AUS|AU|Australia
AUT|AT|Austria
AZE|AZ|Azerbaijan
BHS|BS|Bahamas
BHR|BH|Bahrain
BGD|BD|Bangladesh
BRB|BB|Barbados
BLR|BY|Belarus
BEL|BE|Belgium
BLZ|BZ|Belize
BEN|BJ|Benin
BTN|BT|Bhutan
BOL|BO|Bolivia
BIH|BA|Bosnia and Herzegovina
BWA|BW|Botswana
BRA|BR|Brazil
BRN|BN|Brunei
BGR|BG|Bulgaria
BFA|BF|Burkina Faso
BDI|BI|Burundi
CPV|CV|Cabo Verde
KHM|KH|Cambodia
CMR|CM|Cameroon
CAN|CA|Canada
CAF|CF|Central African Republic
TCD|TD|Chad
CHL|CL|Chile
CHN|CN|China
COL|CO|Colombia
COM|KM|Comoros
COG|CG|Congo
COD|CD|DR Congo
CRI|CR|Costa Rica
CIV|CI|Côte d'Ivoire
HRV|HR|Croatia
CUB|CU|Cuba
CYP|CY|Cyprus
CZE|CZ|Czechia
DNK|DK|Denmark
DJI|DJ|Djibouti
DMA|DM|Dominica
DOM|DO|Dominican Republic
ECU|EC|Ecuador
EGY|EG|Egypt
SLV|SV|El Salvador
GNQ|GQ|Equatorial Guinea
ERI|ER|Eritrea
EST|EE|Estonia
SWZ|SZ|Eswatini
ETH|ET|Ethiopia
FJI|FJ|Fiji
FIN|FI|Finland
FRA|FR|France
GAB|GA|Gabon
GMB|GM|Gambia
GEO|GE|Georgia
DEU|DE|Germany
GHA|GH|Ghana
GRC|GR|Greece
GRL|GL|Greenland
GRD|GD|Grenada
GTM|GT|Guatemala
GIN|GN|Guinea
GNB|GW|Guinea-Bissau
GUY|GY|Guyana
HTI|HT|Haiti
HND|HN|Honduras
HKG|HK|Hong Kong
HUN|HU|Hungary
ISL|IS|Iceland
IND|IN|India
IDN|ID|Indonesia
IRN|IR|Iran
IRQ|IQ|Iraq
IRL|IE|Ireland
ITA|IT|Italy
JAM|JM|Jamaica
JPN|JP|Japan
JOR|JO|Jordan
KAZ|KZ|Kazakhstan
KEN|KE|Kenya
KIR|KI|Kiribati
XKX|XK|Kosovo
KWT|KW|Kuwait
KGZ|KG|Kyrgyzstan
LAO|LA|Laos
LVA|LV|Latvia
LBN|LB|Lebanon
LSO|LS|Lesotho
LBR|LR|Liberia
LBY|LY|Libya
LIE|LI|Liechtenstein
LTU|LT|Lithuania
LUX|LU|Luxembourg
MAC|MO|Macao
MDG|MG|Madagascar
MWI|MW|Malawi
MYS|MY|Malaysia
MDV|MV|Maldives
MLI|ML|Mali
MLT|MT|Malta
MHL|MH|Marshall Islands
MRT|MR|Mauritania
MUS|MU|Mauritius
MEX|MX|Mexico
FSM|FM|Micronesia
MDA|MD|Moldova
MCO|MC|Monaco
MNG|MN|Mongolia
MNE|ME|Montenegro
MAR|MA|Morocco
MOZ|MZ|Mozambique
MMR|MM|Myanmar
NAM|NA|Namibia
NRU|NR|Nauru
NPL|NP|Nepal
NLD|NL|Netherlands
NZL|NZ|New Zealand
NIC|NI|Nicaragua
NER|NE|Niger
NGA|NG|Nigeria
PRK|KP|North Korea
MKD|MK|North Macedonia
NOR|NO|Norway
OMN|OM|Oman
PAK|PK|Pakistan
PLW|PW|Palau
PSE|PS|Palestine
PAN|PA|Panama
PNG|PG|Papua New Guinea
PRY|PY|Paraguay
PER|PE|Peru
PHL|PH|Philippines
POL|PL|Poland
PRT|PT|Portugal
PRI|PR|Puerto Rico
QAT|QA|Qatar
ROU|RO|Romania
RUS|RU|Russia
RWA|RW|Rwanda
KNA|KN|Saint Kitts and Nevis
LCA|LC|Saint Lucia
VCT|VC|Saint Vincent and the Grenadines
WSM|WS|Samoa
SMR|SM|San Marino
STP|ST|São Tomé and Príncipe
SAU|SA|Saudi Arabia
SEN|SN|Senegal
SRB|RS|Serbia
SYC|SC|Seychelles
SLE|SL|Sierra Leone
SGP|SG|Singapore
SVK|SK|Slovakia
SVN|SI|Slovenia
SLB|SB|Solomon Islands
SOM|SO|Somalia
ZAF|ZA|South Africa
KOR|KR|South Korea
SSD|SS|South Sudan
ESP|ES|Spain
LKA|LK|Sri Lanka
SDN|SD|Sudan
SUR|SR|Suriname
SWE|SE|Sweden
CHE|CH|Switzerland
SYR|SY|Syria
TWN|TW|Taiwan
TJK|TJ|Tajikistan
TZA|TZ|Tanzania
THA|TH|Thailand
TLS|TL|Timor-Leste
TGO|TG|Togo
TON|TO|Tonga
TTO|TT|Trinidad and Tobago
TUN|TN|Tunisia
TUR|TR|Türkiye
TKM|TM|Turkmenistan
TUV|TV|Tuvalu
UGA|UG|Uganda
UKR|UA|Ukraine
ARE|AE|United Arab Emirates
GBR|GB|United Kingdom
USA|US|United States
URY|UY|Uruguay
UZB|UZ|Uzbekistan
VUT|VU|Vanuatu
VAT|VA|Vatican City
VEN|VE|Venezuela
VNM|VN|Vietnam
ESH|EH|Western Sahara
YEM|YE|Yemen
ZMB|ZM|Zambia
ZWE|ZW|Zimbabwe`;

  const COUNTRIES = COUNTRY_DATA.trim().split("\n").map((l) => {
    const [iso3, iso2, name] = l.split("|");
    return { iso3, iso2, name };
  }).sort((a, b) => a.name.localeCompare(b.name));
  const BY_ISO3 = Object.fromEntries(COUNTRIES.map((c) => [c.iso3, c]));
  const BY_ISO2 = Object.fromEntries(COUNTRIES.map((c) => [c.iso2, c]));

  // For countries with far-away territories, frame only the main area: [west, south, east, north]
  const FIT_BOX = {
    USA: [-125, 24.5, -66.5, 49.5],
    FRA: [-5.5, 41.2, 9.8, 51.2],
    ESP: [-9.5, 35.9, 4.5, 43.9],
    PRT: [-9.6, 36.9, -6.1, 42.2],
    NLD: [3.2, 50.7, 7.3, 53.6],
    DNK: [8, 54.5, 15.3, 57.8],
    NOR: [4.5, 57.9, 31.5, 71.3],
    GBR: [-8.7, 49.8, 2, 60.9],
    CHL: [-75.7, -56, -66.4, -17.5],
    NZL: [166, -47.4, 178.6, -34.3],
    ECU: [-81.2, -5.1, -75, 1.5]
  };

  const STORE_KEY = "patholytica_map_country";
  const readStore = () => { try { return localStorage.getItem(STORE_KEY); } catch (e) { return null; } };
  const writeStore = (v) => { try { localStorage.setItem(STORE_KEY, v); } catch (e) {} };

  const flag = (iso2) => String.fromCodePoint(...[...iso2].map((c) => 127397 + c.charCodeAt(0)));
  const norm = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const errMsg = (e) => (e && e.message) ? e.message : String(e);
  const hostOf = (u) => { try { return new URL(u).hostname; } catch (e) { return u; } };

  // ── State ──
  let currentISO3 = null;
  let features = [];
  let items = [];
  let zoomBehavior = null;
  let lastT = d3.zoomIdentity;
  let lastW = 0, lastH = 0;
  let loadToken = 0;
  let labelRAF = null;
  const cache = {};

  // ── Networking ──
  async function fetchJSON(url, ms) {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), ms || 15000);
    try {
      const r = await fetch(url, { signal: ctl.signal });
      if (!r.ok) throw new Error("HTTP " + r.status);
      const txt = await r.text();
      try {
        return JSON.parse(txt);
      } catch (e) {
        throw new Error("not valid JSON (starts with: " + txt.slice(0, 40).replace(/\s+/g, " ") + ")");
      }
    } catch (e) {
      if (e && e.name === "AbortError") throw new Error("timed out");
      throw e;
    } finally { clearTimeout(t); }
  }

  async function detectIso2() {
    const tries = [
      async () => (await fetchJSON("https://api.country.is/", 5000)).country,
      async () => (await fetchJSON("https://ipwho.is/", 5000)).country_code,
      async () => (await fetchJSON("https://ipapi.co/json/", 5000)).country_code
    ];
    for (const t of tries) {
      try {
        const v = await t();
        if (v && typeof v === "string") return v.toUpperCase();
      } catch (e) {}
    }
    return null;
  }

  // ── Boundary data ──
  function rewindPoly(poly) {
    if (d3.geoArea({ type: "Polygon", coordinates: poly }) > 2 * Math.PI) {
      return poly.map((r) => r.slice().reverse());
    }
    return poly;
  }
  function fixFeature(f) {
    const g = f.geometry;
    if (!g) return f;
    if (g.type === "Polygon") g.coordinates = rewindPoly(g.coordinates);
    else if (g.type === "MultiPolygon") g.coordinates = g.coordinates.map(rewindPoly);
    return f;
  }
  function toFeatures(gj) {
    let feats = [];
    if (gj && gj.type === "FeatureCollection") feats = gj.features || [];
    else if (gj && gj.type === "Feature") feats = [gj];
    return feats.map(fixFeature).filter((f) => f.geometry);
  }

  // geoBoundaries files live in Git LFS. Browsers can only read them from
  // media.githubusercontent.com (github.com and raw.githubusercontent.com fail).
  function toMediaUrl(u) {
    return String(u)
      .replace("https://github.com/wmgeolab/geoBoundaries/raw/", "https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/")
      .replace("https://raw.githubusercontent.com/wmgeolab/geoBoundaries/", "https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/");
  }

  async function getRegions(code, level, log) {
    const urls = [];
    const add = (u) => { u = toMediaUrl(u); if (urls.indexOf(u) === -1) urls.push(u); };
    try {
      const meta = await fetchJSON("https://www.geoboundaries.org/api/current/gbOpen/" + code + "/" + level + "/", 12000);
      const m = Array.isArray(meta) ? meta[0] : meta;
      if (m && m.simplifiedGeometryGeoJSON) add(m.simplifiedGeometryGeoJSON);
      if (m && m.gjDownloadURL) add(m.gjDownloadURL);
    } catch (e) {
      log.push("geoboundaries.org API (" + code + "): " + errMsg(e));
    }
    const base = "https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/main/releaseData/gbOpen/" + code + "/" + level + "/geoBoundaries-" + code + "-" + level;
    add(base + "_simplified.geojson");
    add(base + ".geojson");
    for (const u of urls) {
      try {
        const f = toFeatures(await fetchJSON(u, 60000));
        if (f.length) return f;
        log.push(hostOf(u) + " (" + code + "): no features");
      } catch (e) {
        log.push(hostOf(u) + " (" + code + "): " + errMsg(e));
      }
    }
    return [];
  }

  // Whole-country outline, used only if province data can't be loaded
  async function getOutline(code, log) {
    try {
      const url = "https://cdn.jsdelivr.net/gh/johan/world.geo.json@master/countries/" + code + ".geo.json";
      return toFeatures(await fetchJSON(url, 20000));
    } catch (e) {
      log.push("outline jsdelivr (" + code + "): " + errMsg(e));
      return [];
    }
  }

  async function fetchCountryFeatures(iso3) {
    const name = BY_ISO3[iso3].name;
    const log = [];
    let outlineOnly = false;
    // Palestine = the entire combined territory
    const codes = iso3 === "PSE" ? ["PSE", "ISR"] : [iso3];
    const results = await Promise.all(codes.map(async (code) => {
      let f = await getRegions(code, "ADM1", log);
      if (f.length) return f;
      f = await getOutline(code, log);
      if (f.length) {
        outlineOnly = true;
        f.forEach((x) => { x.properties = Object.assign({}, x.properties, { shapeName: name }); });
      }
      return f;
    }));
    const all = results.flat();
    if (!all.length) {
      const err = new Error("no data");
      err.log = log;
      throw err;
    }
    all.forEach((f) => {
      const p = f.properties || (f.properties = {});
      p._name = String(p.shapeName || p.shapeISO || p.name || "").trim();
    });
    return { feats: all, outlineOnly: outlineOnly };
  }

  // ── Loading a country ──
  function updateCountryButton(c) {
    $("#countryBtn .fl").textContent = flag(c.iso2);
    $("#countryBtn .nm").textContent = c.name;
  }

  async function loadCountry(iso3, opts) {
    const c = BY_ISO3[iso3];
    if (!c) return;
    const token = ++loadToken;
    currentISO3 = iso3;
    updateCountryButton(c);
    if (opts && opts.persist) writeStore(iso3);
    hideTooltip();
    hintEl.textContent = HINT_DEFAULT;
    hintEl.classList.remove("warn");
    showStatus("Loading " + c.name + "…");
    svg.selectAll("*").remove();
    features = []; items = [];
    try {
      let res = cache[iso3];
      if (!res) {
        res = await fetchCountryFeatures(iso3);
        if (!res.outlineOnly) cache[iso3] = res;
      }
      if (token !== loadToken) return;
      features = res.feats;
      hideStatus();
      if (res.outlineOnly) {
        hintEl.textContent = "Province data couldn't be loaded, so only the outline is shown. Re-select the country to retry.";
        hintEl.classList.add("warn");
      }
      draw();
    } catch (e) {
      if (token !== loadToken) return;
      showStatus("Couldn't load " + c.name + ".\nHere is exactly what failed:", {
        error: true, retry: true, log: (e && e.log && e.log.length) ? e.log : [errMsg(e)]
      });
    }
  }

  // ── Drawing ──
  function draw() {
    const w = window.innerWidth, h = window.innerHeight;
    lastW = w; lastH = h;
    svg.selectAll("*").remove();
    svg.attr("viewBox", [0, 0, w, h]);

    const fc = { type: "FeatureCollection", features: features };
    const box = FIT_BOX[currentISO3];
    const fitGeo = box
      ? { type: "MultiPoint", coordinates: [[box[0], box[1]], [box[2], box[1]], [box[2], box[3]], [box[0], box[3]]] }
      : fc;
    const lon0 = box ? (box[0] + box[2]) / 2 : d3.geoCentroid(fc)[0];

    const padT = h < 500 ? 60 : 92, padB = h < 500 ? 70 : 108, padX = 14;
    const projection = d3.geoEqualEarth().rotate([-lon0, 0])
      .fitExtent([[padX, padT], [w - padX, h - padB]], fitGeo);
    const path = d3.geoPath(projection);

    const g = svg.append("g");

    g.selectAll("path.region")
      .data(features)
      .join("path")
      .attr("class", "region")
      .attr("d", path)
      .on("pointerenter", (e, d) => showTip(e, d.properties._name))
      .on("pointermove", moveTip)
      .on("pointerleave", hideTooltip)
      .on("click", (e, d) => {
        g.selectAll(".region").classed("active", false);
        d3.select(e.currentTarget).classed("active", true);
        showTip(e, d.properties._name);
      });

    // Label anchors: centroid of each region's largest piece
    const labelG = svg.append("g");
    items = features.map((f) => {
      let best = f.geometry;
      if (best.type === "MultiPolygon") {
        let max = -1;
        best.coordinates.forEach((coords) => {
          const poly = { type: "Polygon", coordinates: coords };
          const a = d3.geoArea(poly);
          if (a > max) { max = a; best = poly; }
        });
      }
      const c = path.centroid(best);
      const bb = path.bounds(best);
      let name = f.properties._name;
      if (name.length > 26) name = name.slice(0, 25) + "…";
      return {
        name: name, x: c[0], y: c[1],
        bw: bb[1][0] - bb[0][0], bh: bb[1][1] - bb[0][1],
        area: (bb[1][0] - bb[0][0]) * (bb[1][1] - bb[0][1])
      };
    }).filter((d) => d.name && isFinite(d.x) && isFinite(d.y))
      .sort((a, b) => b.area - a.area);

    items.forEach((d) => {
      d.w = d.name.length * 6.1 + 8;
      d.el = labelG.append("text").attr("class", "lbl").text(d.name).style("display", "none");
    });

    zoomBehavior = d3.zoom()
      .extent([[0, 0], [w, h]])
      .scaleExtent([1, 60])
      .translateExtent([[-w * 0.6, -h * 0.6], [w * 1.6, h * 1.6]])
      .on("zoom", (e) => {
        g.attr("transform", e.transform);
        lastT = e.transform;
        if (!labelRAF) labelRAF = requestAnimationFrame(() => { labelRAF = null; updateLabels(lastT); });
      });

    svg.on("click.bg", (e) => {
      if (e.target === svg.node()) { g.selectAll(".region").classed("active", false); hideTooltip(); }
    });

    svg.call(zoomBehavior);
    svg.call(zoomBehavior.transform, d3.zoomIdentity);
  }

  // Show as many labels as fit without overlapping, biggest regions first
  function updateLabels(t) {
    const W = window.innerWidth, H = window.innerHeight;
    const top = 70, bottom = H - 70;
    const placed = [];
    const hgt = 14;
    for (const d of items) {
      const sx = t.applyX(d.x), sy = t.applyY(d.y);
      const x0 = sx - d.w / 2, x1 = sx + d.w / 2, y0 = sy - hgt / 2, y1 = sy + hgt / 2;
      let show = x1 > 0 && x0 < W && y1 > top && y0 < bottom;
      if (show) show = d.bw * t.k >= d.w * 0.5 || d.bh * t.k >= hgt * 2.5;
      if (show) {
        for (const p of placed) {
          if (x0 < p[2] && x1 > p[0] && y0 < p[3] && y1 > p[1]) { show = false; break; }
        }
      }
      if (show) {
        placed.push([x0, y0, x1, y1]);
        d.el.attr("transform", "translate(" + sx + "," + sy + ")").style("display", null);
      } else {
        d.el.style("display", "none");
      }
    }
  }

  // ── Tooltip ──
  function showTip(e, text) {
    tooltip.textContent = text || "Unknown";
    tooltip.style.opacity = 1;
    moveTip(e);
  }
  function moveTip(e) {
    const tw = tooltip.offsetWidth || 100;
    let x = e.clientX + 14;
    let y = e.clientY + 14;
    x = Math.max(8, Math.min(x, window.innerWidth - tw - 8));
    y = Math.max(8, Math.min(y, window.innerHeight - 50));
    tooltip.style.left = x + "px";
    tooltip.style.top = y + "px";
  }
  function hideTooltip() { tooltip.style.opacity = 0; }

  // ── Reset / Retry ──
  $("#reset").addEventListener("click", () => {
    svg.selectAll(".region").classed("active", false);
    hideTooltip();
    if (zoomBehavior) svg.transition().duration(600).call(zoomBehavior.transform, d3.zoomIdentity);
  });
  $("#retryBtn").addEventListener("click", () => {
    if (currentISO3) loadCountry(currentISO3);
    else init();
  });

  // ── Country picker ──
  const sheet = $("#sheet"), listEl = $("#sheetList"), searchEl = $("#sheetSearch");
  function renderList(q) {
    const query = norm(q || "").trim();
    const rows = COUNTRIES.filter((c) => norm(c.name).includes(query));
    listEl.innerHTML = rows.length
      ? rows.map((c) =>
          '<button class="crow' + (c.iso3 === currentISO3 ? " on" : "") + '" data-iso="' + c.iso3 + '">' +
          '<span class="fl">' + flag(c.iso2) + '</span><span class="nm">' + c.name + '</span>' +
          (c.iso3 === currentISO3 ? '<i class="fas fa-check"></i>' : "") + "</button>"
        ).join("")
      : '<div class="none">No match</div>';
  }
  function openSheet() {
    searchEl.value = "";
    renderList("");
    sheet.classList.add("open");
  }
  function closeSheet() { sheet.classList.remove("open"); searchEl.blur(); }

  $("#countryBtn").addEventListener("click", openSheet);
  $("#sheetClose").addEventListener("click", closeSheet);
  sheet.addEventListener("click", (e) => { if (e.target === sheet) closeSheet(); });
  searchEl.addEventListener("input", () => renderList(searchEl.value));
  listEl.addEventListener("click", (e) => {
    const row = e.target.closest(".crow");
    if (!row) return;
    closeSheet();
    loadCountry(row.dataset.iso, { persist: true });
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheet(); });

  // ── Resize ──
  window.addEventListener("resize", () => {
    if (!features.length) return;
    // Ignore small height changes (phone address bar showing/hiding)
    if (Math.abs(window.innerWidth - lastW) > 1 || Math.abs(window.innerHeight - lastH) > 150) draw();
  });

  // ── Start ──
  async function init() {
    const saved = readStore();
    if (saved && BY_ISO3[saved]) { loadCountry(saved); return; }

    showStatus("Finding your country…");
    let iso2 = await detectIso2();
    if (iso2 === "IL") iso2 = "PS"; // Israel is not listed; maps to Palestine
    const c = iso2 && BY_ISO2[iso2];
    if (c) {
      loadCountry(c.iso3, { persist: true });
    } else {
      showStatus("Couldn't detect your country. Pick one to start.", { error: true });
      openSheet();
    }
  }
  init();
})();
