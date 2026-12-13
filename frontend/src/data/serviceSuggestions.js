export const serviceSuggestions = [
  { name: 'Amazon Prime', category: 'Shopping & Entertainment' },
  { name: 'Apple Music', category: 'Music' },
  { name: 'Disney+ Hotstar', category: 'Entertainment' },
  { name: 'Google One', category: 'Cloud Storage' },
  { name: 'JioHotstar', category: 'Entertainment' },
  { name: 'JioSaavn', category: 'Music' },
  { name: 'Netflix', category: 'Entertainment' },
  { name: 'Prime Video', category: 'Entertainment' },
  { name: 'Spotify', category: 'Music' },
  { name: 'SonyLIV', category: 'Entertainment' },
  { name: 'YouTube Music', category: 'Music' },
  { name: 'YouTube Premium', category: 'Entertainment' },
  { name: 'ZEE5', category: 'Entertainment' },
]

export function searchServices(query) {
  const normalizedQuery = query.trim().toLowerCase()

  if (normalizedQuery.length < 2) {
    return []
  }

  return serviceSuggestions
    .filter((service) =>
      service.name.toLowerCase().includes(normalizedQuery),
    )
    .slice(0, 6)
}