const EARTH_RADIUS_KM = 6371;

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

export function haversineDistanceKm(lat1, lng1, lat2, lng2) {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Moves a coordinate one step toward a target coordinate.
 * stepKm ~ 0.01 km/sec (~36 km/h).
 */
export function moveTowards(currentLat, currentLng, targetLat, targetLng, stepKm = 0.012) {
  const distanceKm = haversineDistanceKm(currentLat, currentLng, targetLat, targetLng);
  if (distanceKm <= stepKm || distanceKm < 0.02) {
    return { latitude: targetLat, longitude: targetLng, arrived: true, remainingKm: 0 };
  }
  const ratio = stepKm / distanceKm;
  return {
    latitude: Number((currentLat + (targetLat - currentLat) * ratio).toFixed(6)),
    longitude: Number((currentLng + (targetLng - currentLng) * ratio).toFixed(6)),
    arrived: false,
    remainingKm: Number((distanceKm - stepKm).toFixed(2)),
  };
}
