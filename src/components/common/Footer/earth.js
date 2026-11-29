// Point classes as a segmentation model would label them; the footer is always "space" dark.
export const EARTH_CLASSES = {
  ocean: { label: 'ocean', color: '#1e3a8a' },
  land: { label: 'land', color: '#34d399' },
  ice: { label: 'ice', color: '#e0f2fe' },
  urban: { label: 'urban', color: '#fbbf24' },
  signal: { label: 'signal', color: '#f472b6' },
};

// The message route: where I study, where I'm headed, where the work was presented.
export const ROUTE = [
  { name: 'Bhopal', lat: 23.26, lon: 77.41 },
  { name: 'Tokyo', lat: 35.68, lon: 139.69 },
  { name: 'Riverside', lat: 33.95, lon: -117.4 },
];

// Major metros, drawn as dense "urban" returns.
export const CITIES = [
  ...ROUTE,
  [28.61, 77.21], [19.08, 72.88], [12.97, 77.59], [22.57, 88.36], [31.23, 121.47], [39.9, 116.4],
  [37.57, 126.98], [1.35, 103.82], [-6.2, 106.85], [14.6, 120.98], [-33.87, 151.21], [30.04, 31.24],
  [6.52, 3.38], [-1.29, 36.82], [51.51, -0.13], [48.86, 2.35], [52.52, 13.4], [55.76, 37.62],
  [41.01, 28.98], [40.71, -74.01], [41.88, -87.63], [34.05, -118.24], [19.43, -99.13], [-23.55, -46.63],
  [-34.6, -58.38], [25.2, 55.27], [43.65, -79.38], [-26.2, 28.05],
].map((c) => (Array.isArray(c) ? { lat: c[0], lon: c[1] } : c));

// lat/lon in degrees to a point on a sphere of radius r; lon 0 faces +z, east is +x, north is +y.
export const toXYZ = (lat, lon, r = 1) => {
  const a = (lat * Math.PI) / 180, b = (lon * Math.PI) / 180;
  return [r * Math.cos(a) * Math.sin(b), r * Math.sin(a), r * Math.cos(a) * Math.cos(b)];
};

// The 3D scenes are only worth fetching on a decent connection (reduced motion gets a still frame).
export const canUse3D = () => {
  const c = navigator.connection;
  return !c?.saveData && !/2g/.test(c?.effectiveType || '');
};
