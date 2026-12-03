import type { GeoJsonPolygon } from '@/api/types';

/** The middle of the box around `points`, as `[lat, lon]`; `null` with none. */
export function centerOf(points: [number, number][]): [number, number] | null {
  if (points.length === 0) return null;
  const lats = points.map(([lat]) => lat);
  const lons = points.map(([, lon]) => lon);
  return [
    (Math.min(...lats) + Math.max(...lats)) / 2,
    (Math.min(...lons) + Math.max(...lons)) / 2,
  ];
}

/** GeoJSON rings are `[lon, lat]`; Leaflet wants `[lat, lon]`. */
export function toLatLngs(polygon: GeoJsonPolygon): [number, number][] {
  return (polygon.coordinates[0] ?? []).map(([lon, lat]) => [lat as number, lon as number]);
}
