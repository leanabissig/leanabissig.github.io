// Places on the rewind map. The sheet is the Web Mercator drawing that
// scripts/rewind-map.mjs produced; these functions put points and routes on it.
import map from "../data/rewind-map.json";

export type Point = [x: number, y: number];
export interface Place {
  lat: number;
  lon: number;
}

const RAD = Math.PI / 180;
const scale = map.width / (2 * Math.PI);
const mercator = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2));
const top = mercator(map.latTop);

export function project({ lat, lon }: Place): Point {
  return [((lon + 180) / 360) * map.width, (top - mercator(lat)) * scale];
}

/** Great-circle distance in kilometres. */
export function distanceKm(a: Place, b: Place): number {
  const h =
    Math.sin(((b.lat - a.lat) * RAD) / 2) ** 2 +
    Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(((b.lon - a.lon) * RAD) / 2) ** 2;
  return 2 * 6371.0088 * Math.asin(Math.sqrt(h));
}

/** The great circle from a to b as SVG path data on the sheet. */
export function routePath(a: Place, b: Place, steps = 48): string {
  const vector = ({ lat, lon }: Place) => [
    Math.cos(lat * RAD) * Math.cos(lon * RAD),
    Math.cos(lat * RAD) * Math.sin(lon * RAD),
    Math.sin(lat * RAD),
  ];
  const [u, v] = [vector(a), vector(b)];
  const angle = Math.acos(Math.min(1, u[0]! * v[0]! + u[1]! * v[1]! + u[2]! * v[2]!));
  const points: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const [p, q] = angle ? [Math.sin((1 - t) * angle), Math.sin(t * angle)] : [1 - t, t];
    const [x, y, z] = [0, 1, 2].map((k) => p * u[k]! + q * v[k]!) as [number, number, number];
    const [px, py] = project({ lat: Math.atan2(z, Math.hypot(x, y)) / RAD, lon: Math.atan2(y, x) / RAD });
    points.push(`${px.toFixed(2)} ${py.toFixed(2)}`);
  }
  return `M${points.join("L")}`;
}

export type View = [x: number, y: number, width: number, height: number];

/** The part of the sheet that shows all points with room around them, in the given shape. */
export function fitView(points: Point[], aspect: number, padding = 0.3, minWidth = 14): View {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  let width = (Math.max(...xs) - Math.min(...xs)) * (1 + 2 * padding);
  let height = (Math.max(...ys) - Math.min(...ys)) * (1 + 2 * padding);
  width = Math.max(width, minWidth, height * aspect);
  height = width / aspect;
  const x = (Math.max(...xs) + Math.min(...xs)) / 2 - width / 2;
  let y = (Math.max(...ys) + Math.min(...ys)) / 2 - height / 2;
  // Keep the cut-off northern edge of the sheet out of sight where possible.
  if (height <= map.height) y = Math.max(0, Math.min(map.height - height, y));
  return [x, y, width, height];
}
