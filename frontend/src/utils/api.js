const API_PORT = process.env.REACT_APP_API_PORT || '3001';

// REACT_APP_API_BASE (build-time) lets a same-origin reverse proxy serve /api over HTTPS;
// set it to an empty string for relative URLs. Unset keeps the original LAN behaviour.
export const API_BASE = process.env.REACT_APP_API_BASE ?? `http://${window.location.hostname}:${API_PORT}`;
