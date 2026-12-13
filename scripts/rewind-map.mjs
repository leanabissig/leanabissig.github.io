// Builds src/data/rewind-map.json, the map behind the season rewind: the world
// in a coarse outline and Europe, where seven of the eight races were, in detail.
//
// Source: Natural Earth (public domain) as packaged by world-atlas 2.0.2.
//   mkdir atlas && cd atlas
//   curl -LO https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-110m.json
//   curl -LO https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-50m.json
//   node scripts/rewind-map.mjs atlas
//
// The result is committed; the site build does not run this script.
import fs from "node:fs";
import path from "node:path";

const dir = process.argv[2];
if (!dir) throw new Error("Usage: node scripts/rewind-map.mjs <folder with the world-atlas files>");
const read = (file) => JSON.parse(fs.readFileSync(path.join(dir, file), "utf8"));

// Web Mercator on a 1000-unit-wide sheet, cut off below Cape Horn and at 82° north,
// so the great circle from Winterthur to Kona (up to 79.6° north) stays on it.
const WIDTH = 1000;
const LAT_TOP = 82;
const LAT_BOTTOM = -58;
const scale = WIDTH / (2 * Math.PI);
const mercator = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const yTop = mercator(LAT_TOP);
const HEIGHT = Math.round((yTop - mercator(LAT_BOTTOM)) * scale);
const project = ([lon, lat]) => [
  ((lon + 180) / 360) * WIDTH,
  (yTop - mercator(Math.max(-85, Math.min(85, lat)))) * scale,
];

// The window drawn from the detailed file: western and central Europe.
const DETAIL = { west: -13, east: 25, south: 33, north: 60 };
const [dx0, dy0] = project([DETAIL.west, DETAIL.north]);
const [dx1, dy1] = project([DETAIL.east, DETAIL.south]);

// Countries Leana raced in during 2026, by ISO 3166 numeric code.
const VISITED = { ES: "724", DK: "208", CH: "756", AT: "040", FR: "250", PT: "620", AU: "036" };

function decode(topology) {
  const { scale: s, translate: t } = topology.transform;
  const arcs = topology.arcs.map((arc) => {
    let x = 0;
    let y = 0;
    return arc.map(([dx, dy]) => [(x += dx) * s[0] + t[0], (y += dy) * s[1] + t[1]]);
  });
  const ring = (indexes) =>
    indexes.flatMap((index, n) => {
      const points = index < 0 ? arcs[~index].toReversed() : arcs[index];
      return n ? points.slice(1) : points;
    });
  // Every polygon as a list of rings (outline first, then holes), in degrees.
  const polygons = (geometry) =>
    (geometry.type === "Polygon" ? [geometry.arcs] : geometry.arcs).map((polygon) => polygon.map(ring));
  // Arcs that two countries share are borders; the rest is coast.
  const uses = new Map();
  for (const geometry of topology.objects.countries.geometries) {
    const seen = new Set();
    for (const polygon of geometry.type === "Polygon" ? [geometry.arcs] : geometry.arcs)
      for (const r of polygon) for (const index of r) seen.add(index < 0 ? ~index : index);
    for (const index of seen) uses.set(index, (uses.get(index) ?? 0) + 1);
  }
  const borders = [...uses].filter(([, count]) => count > 1).map(([index]) => arcs[index]);
  return { topology, polygons, borders };
}

// A ring that crosses the antimeridian would jump across the whole sheet:
// carry its longitudes on past 180° instead, where the sheet's edge cuts them off.
function unwrap(ring) {
  let shift = 0;
  return ring.map(([lon, lat], i) => {
    if (i) {
      const step = lon - ring[i - 1][0];
      if (step < -180) shift += 360;
      else if (step > 180) shift -= 360;
    }
    return [lon + shift, lat];
  });
}

const area = (ring) => {
  let sum = 0;
  for (let i = 0; i < ring.length - 1; i++) sum += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
  return Math.abs(sum / 2);
};

// Douglas–Peucker: drop points that move the line by less than `tolerance`.
function simplify(points, tolerance) {
  if (points.length < 3) return points;
  const keep = new Uint8Array(points.length);
  const end = points.length - 1;
  keep[0] = keep[end] = 1;
  const stack = [[0, end]];
  // A closed ring has no baseline: split it at the point farthest from its start.
  if (points[0][0] === points[end][0] && points[0][1] === points[end][1]) {
    let far = 0;
    let at = 0;
    for (let i = 1; i < end; i++) {
      const distance = Math.hypot(points[i][0] - points[0][0], points[i][1] - points[0][1]);
      if (distance > far) [far, at] = [distance, i];
    }
    keep[at] = 1;
    stack.splice(0, 1, [0, at], [at, end]);
  }
  while (stack.length) {
    const [first, last] = stack.pop();
    const [ax, ay] = points[first];
    const [bx, by] = points[last];
    const length = Math.hypot(bx - ax, by - ay) || 1e-9;
    let worst = 0;
    let at = -1;
    for (let i = first + 1; i < last; i++) {
      const distance = Math.abs((bx - ax) * (ay - points[i][1]) - (ax - points[i][0]) * (by - ay)) / length;
      if (distance > worst) [worst, at] = [distance, i];
    }
    if (worst > tolerance) {
      keep[at] = 1;
      stack.push([first, at], [at, last]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

// Sutherland–Hodgman: the part of a ring inside the detail window.
function clipRing(ring) {
  const edges = [
    [(p) => p[0] >= dx0, (a, b) => [dx0, a[1] + ((b[1] - a[1]) * (dx0 - a[0])) / (b[0] - a[0])]],
    [(p) => p[0] <= dx1, (a, b) => [dx1, a[1] + ((b[1] - a[1]) * (dx1 - a[0])) / (b[0] - a[0])]],
    [(p) => p[1] >= dy0, (a, b) => [a[0] + ((b[0] - a[0]) * (dy0 - a[1])) / (b[1] - a[1]), dy0]],
    [(p) => p[1] <= dy1, (a, b) => [a[0] + ((b[0] - a[0]) * (dy1 - a[1])) / (b[1] - a[1]), dy1]],
  ];
  let output = ring;
  for (const [inside, cross] of edges) {
    const input = output;
    output = [];
    for (let i = 0; i < input.length; i++) {
      const current = input[i];
      const previous = input[(i + input.length - 1) % input.length];
      if (inside(current)) {
        if (!inside(previous)) output.push(cross(previous, current));
        output.push(current);
      } else if (inside(previous)) output.push(cross(previous, current));
    }
    if (!output.length) return output;
  }
  return output;
}

// The stretches of a line inside the detail window.
function clipLine(line) {
  const inside = (p) => p[0] >= dx0 && p[0] <= dx1 && p[1] >= dy0 && p[1] <= dy1;
  const runs = [];
  let run = [];
  for (const point of line) {
    if (inside(point)) run.push(point);
    else if (run.length) {
      runs.push(run);
      run = [];
    }
  }
  if (run.length) runs.push(run);
  return runs.filter((r) => r.length > 1);
}

const number = (value, digits) => {
  const text = value.toFixed(digits).replace(/\.?0+$/, "");
  return text === "-0" ? "0" : text.replace(/^(-?)0\./, "$1.");
};
// Compact SVG path data: absolute start, relative steps.
function pathData(lines, digits, close) {
  const unit = 10 ** digits;
  return lines
    .map((line) => {
      let [x, y] = line[0].map((v) => Math.round(v * unit) / unit);
      let d = `M${number(x, digits)} ${number(y, digits)}l`;
      const steps = [];
      for (const point of line.slice(1)) {
        const nx = Math.round(point[0] * unit) / unit;
        const ny = Math.round(point[1] * unit) / unit;
        if (nx === x && ny === y) continue;
        steps.push(`${number(nx - x, digits)} ${number(ny - y, digits)}`);
        [x, y] = [nx, ny];
      }
      if (!steps.length) return "";
      d += steps.join(" ");
      return close ? `${d}z` : d;
    })
    .join("");
}

const coarse = decode(read("countries-110m.json"));
const fine = decode(read("countries-50m.json"));
const projected = (rings) => rings.map((ring) => ring.map(project));
const southOfMap = (ring) => ring.every(([, lat]) => lat < LAT_BOTTOM);

// World: land without Antarctica, and the borders between countries.
const coarseLand = coarse
  .polygons(coarse.topology.objects.land.geometries[0])
  .flat()
  .filter((ring) => !southOfMap(ring))
  .map((ring) => simplify(unwrap(ring).map(project), 0.05))
  .filter((ring) => ring.length > 3 && area(ring) > 0.02);
const coarseBorders = coarse.borders.map((line) => simplify(unwrap(line).map(project), 0.05));

// Europe: the same two layers from the detailed file, cut to the window.
const fineLand = fine
  .polygons(fine.topology.objects.land.geometries[0])
  .flat()
  .map((ring) => clipRing(ring.map(project)))
  .filter((ring) => ring.length > 3)
  .map((ring) => simplify([...ring, ring[0]], 0.012))
  .filter((ring) => ring.length > 3 && area(ring) > 0.0015);
const fineBorders = fine.borders.flatMap((line) => clipLine(line.map(project))).map((line) => simplify(line, 0.012));

// Visited countries: European ones in detail, Australia from the world file.
const country = (source, id) => source.topology.objects.countries.geometries.find((g) => g.id === id);
const countries = {};
for (const [code, id] of Object.entries(VISITED)) {
  const source = code === "AU" ? coarse : fine;
  const tolerance = code === "AU" ? 0.05 : 0.012;
  const rings = source
    .polygons(country(source, id))
    // France's overseas departments stay grey: Leana raced in Nice.
    .filter((polygon) => code !== "FR" || polygon[0].every(([lon, lat]) => lon > -10 && lat > 40))
    .flatMap(projected)
    .map((ring) => simplify(ring, tolerance))
    .filter((ring) => ring.length > 3 && area(ring) > (code === "AU" ? 0.02 : 0.0015));
  countries[code] = pathData(rings, code === "AU" ? 1 : 2, true);
}

const round = (v) => Math.round(v * 100) / 100;
const map = {
  source: "Natural Earth via world-atlas 2.0.2, built by scripts/rewind-map.mjs",
  width: WIDTH,
  height: HEIGHT,
  latTop: LAT_TOP,
  detail: [round(dx0), round(dy0), round(dx1), round(dy1)],
  world: { land: pathData(coarseLand, 1, true), borders: pathData(coarseBorders, 1, false) },
  europe: { land: pathData(fineLand, 2, true), borders: pathData(fineBorders, 2, false) },
  countries,
};
const out = new URL("../src/data/rewind-map.json", import.meta.url);
fs.writeFileSync(out, JSON.stringify(map) + "\n");
const kb = (text) => `${(text.length / 1024).toFixed(0)} KB`;
console.log(
  `rewind-map.json ${kb(JSON.stringify(map))}: world ${kb(map.world.land + map.world.borders)}, europe ${kb(map.europe.land + map.europe.borders)}, countries ${kb(Object.values(countries).join(""))}, sheet ${WIDTH}×${HEIGHT}`,
);
