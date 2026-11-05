// Satu definisi severity untuk peta, tabel, KPI, dan laporan (level rule Wazuh 0-15).
export const SEV_HEX = {
  critical: '#ff2d55',
  high: '#ff8800',
  medium: '#ffcc00',
  low: '#22d3a6',
};

export const SEV_LABEL = { critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low' };
export const SEV_TIERS = ['critical', 'high', 'medium', 'low'];

export const sevTier = (level) => {
  if (level >= 9) return 'critical';
  if (level >= 7) return 'high';
  if (level >= 5) return 'medium';
  return 'low';
};
export const sevColor = (level) => SEV_HEX[sevTier(level)];
