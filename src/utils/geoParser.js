// Parser GeoJSON & konverter otomatis SVY21 -> WGS84
import proj4 from 'proj4';

// Definisi proyeksi resmi Singapore SVY21 (EPSG:3414) ke WGS84 (EPSG:4326)
const SVY21_DEF =
  '+proj=tmerc +lat_0=1.366666666666667 +lon_0=103.8333333333333 +k=1 +x_0=28001.642 +y_0=38744.572 +ellps=WGS84 +units=m +no_defs';

/**
 * Mengonversi koordinat jika terdeteksi dalam format SVY21 (nilai > 180),
 * atau mempertahankan jika sudah dalam WGS84.
 */
function transformCoord(coord) {
  const [x, y, z = 0] = coord;
  if (Math.abs(x) > 180 || Math.abs(y) > 90) {
    const [lon, lat] = proj4(SVY21_DEF, 'WGS84', [x, y]);
    return [lon, lat, z];
  }
  return [x, y, z];
}

function processRing(ring) {
  return ring.map(transformCoord);
}

/**
 * Memuat dan menormalisasi National Map Polygon.geojson
 */
export async function loadSingaporeGeoJson(url = '/NationalMapPolygon.geojson') {
  const response = await fetch(encodeURI(url));
  if (!response.ok) {
    throw new Error(`Gagal memuat GeoJSON (${response.status}): ${response.statusText}`);
  }

  const rawData = await response.json();

  const normalizedFeatures = rawData.features
    .filter((f) => f && f.geometry && f.geometry.coordinates)
    .map((feature) => {
      const { type, coordinates } = feature.geometry;
      let normalizedCoords = coordinates;

      if (type === 'Polygon') {
        normalizedCoords = coordinates.map(processRing);
      } else if (type === 'MultiPolygon') {
        normalizedCoords = coordinates.map((polygon) => polygon.map(processRing));
      }

      return {
        ...feature,
        geometry: {
          ...feature.geometry,
          coordinates: normalizedCoords,
        },
      };
    });

  return {
    ...rawData,
    features: normalizedFeatures,
  };
}