export function formatCurrency(amount, currency = '$') {
  const num = Number(amount) || 0;
  return `${currency}${num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatCoords(lat, lng) {
  return `${Number(lat).toFixed(4)}, ${Number(lng).toFixed(4)}`;
}

export function interpolateLatLng(routeCoords, progress) {
  if (!routeCoords || routeCoords.length === 0) return [12.9716, 77.5946];
  if (routeCoords.length === 1) return routeCoords[0];
  const segments = routeCoords.length - 1;
  const scaled = Math.max(0, Math.min(0.9999, progress)) * segments;
  const idx = Math.floor(scaled);
  const t = scaled - idx;
  const [lat1, lng1] = routeCoords[idx];
  const [lat2, lng2] = routeCoords[idx + 1];
  return [lat1 + (lat2 - lat1) * t, lng1 + (lng2 - lng1) * t];
}
