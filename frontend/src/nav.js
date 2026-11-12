// Satu sumber untuk isi sidebar, breadcrumb, dan judul tab browser.
export const NAV_GROUPS = [
  {
    label: 'Pantau',
    items: [
      { id: 'overview', path: '/', label: 'Overview', icon: 'globe' },
      { id: 'alerts', path: '/alerts', label: 'Security alerts', icon: 'alert', badge: 'critical' },
    ],
  },
  {
    label: 'Selidiki',
    items: [
      { id: 'attackers', path: '/attackers', label: 'Penyerang', icon: 'crosshair' },
      { id: 'mitre', path: '/mitre', label: 'MITRE ATT&CK', icon: 'grid' },
      { id: 'agents', path: '/agents', label: 'Agents', icon: 'server' },
    ],
  },
  {
    label: 'Analisis',
    items: [
      { id: 'jagad', action: 'jagad', label: 'JAGAD AI', icon: 'eye', kbd: 'J' },
      { id: 'reports', path: '/reports', label: 'Laporan', icon: 'file' },
    ],
  },
];

// Mode Academy (ADR-01): workspace pribadi untuk semua peran, kelola kelas untuk guru dan admin.
const WORKSPACE_GROUP = {
  label: 'Workspace',
  items: [
    { id: 'cases', path: '/cases', label: 'Kasus', icon: 'briefcase' },
    { id: 'history', path: '/history', label: 'Riwayat', icon: 'clock' },
  ],
};
const CLASS_GROUP = {
  label: 'Kelas',
  items: [
    { id: 'classes', path: '/classes', label: 'Kelola kelas', icon: 'users' },
    { id: 'latihan', path: '/latihan', label: 'Latihan', icon: 'activity' },
    { id: 'review', path: '/review', label: 'Tinjau siswa', icon: 'clipboard' },
  ],
};
// Hanya admin: kesehatan Replay Engine, Wazuh Academy, sumber alert, dan backup.
const SYSTEM_GROUP = {
  label: 'Sistem',
  items: [
    { id: 'status', path: '/status', label: 'Status sistem', icon: 'server' },
  ],
};

export function navGroups(mode = 'protect', role = null) {
  if (mode !== 'academy') return NAV_GROUPS;
  // JAGAD AI hanya untuk guru dan admin di Academy; siswa tidak, agar latihan tidak punya "kunci jawaban" instan.
  const canJagad = role === 'admin' || role === 'teacher';
  const analisis = canJagad
    ? NAV_GROUPS[2]
    : { ...NAV_GROUPS[2], items: NAV_GROUPS[2].items.filter((i) => i.id !== 'jagad') };
  const groups = [NAV_GROUPS[0], NAV_GROUPS[1], WORKSPACE_GROUP, analisis];
  if (role === 'admin' || role === 'teacher') groups.push(CLASS_GROUP);
  if (role === 'admin') groups.push(SYSTEM_GROUP);
  return groups;
}

const SETTINGS_PAGE = { id: 'settings', path: '/settings', label: 'Pengaturan', icon: 'settings', group: 'Sistem' };

// Halaman yang boleh dibuka di mode dan peran ini. Path lain dianggap tidak ada (dashboard kembali ke Overview).
export function pageFor(path, mode = 'protect', role = null) {
  const pages = [
    ...navGroups(mode, role).flatMap((g) => g.items.filter((i) => i.path).map((i) => ({ ...i, group: g.label }))),
    SETTINGS_PAGE,
  ];
  return pages.find((p) => p.path === path) || null;
}
