import { haversineDistanceKm } from '../utils/geo.js';

export const distanceService = {
  betweenCoordinates(latitudeA, longitudeA, latitudeB, longitudeB) {
    return haversineDistanceKm(latitudeA, longitudeA, latitudeB, longitudeB);
  },
};
