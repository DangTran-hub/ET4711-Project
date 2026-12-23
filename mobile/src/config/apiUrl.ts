export function apiUrl(configured?: string, developmentHost?: string) {
  const base = configured?.trim().replace(/\/+$/, '');
  if (base) return base.endsWith('/api/v1') ? base : base + '/api/v1';

  // Expo LAN development only. Never forward tokens to tunnel or public hosts.
  const host = developmentHost?.match(/^(\d{1,3}(?:\.\d{1,3}){3}):\d+$/)?.[1];
  if (!host) return undefined;
  const octets = host.split('.').map(Number);
  if (octets.some(n => n > 255)) return undefined;
  const [a, b] = octets;
  if (a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)) {
    return 'http://' + host + ':3000/api/v1';
  }
}
