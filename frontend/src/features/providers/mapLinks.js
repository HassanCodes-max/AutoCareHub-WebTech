// OpenStreetMap links only: the app does not track location or provide navigation.
export function osmLink(provider) {
  const { lat, lng } = provider.location || {};
  if (typeof lat === 'number' && typeof lng === 'number') {
    return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`;
  }
  return `https://www.openstreetmap.org/search?query=${encodeURIComponent(`${provider.address}, ${provider.city}`)}`;
}

export function osmEmbed(provider) {
  const { lat, lng } = provider.location || {};
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;
  const d = 0.006;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${lng - d}%2C${lat - d}%2C${lng + d}%2C${lat + d}&layer=mapnik&marker=${lat}%2C${lng}`;
}
