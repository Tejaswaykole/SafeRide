// Centralized SafeRide Portal API & WebSocket Configuration

const envApiUrl = import.meta.env.VITE_API_BASE_URL?.trim();

export const AUTH_TOKEN_KEY = 'saferide_token';
export const AUTH_USER_KEY = 'saferide_user';

const getHost = (): string => {
  if (typeof window !== 'undefined' && window.location.hostname) {
    return window.location.hostname;
  }
  return '127.0.0.1';
};

export const getApiBaseUrl = (): string => {
  if (envApiUrl) {
    return envApiUrl.replace(/\/+$/, '');
  }
  const host = getHost();
  if (
    host !== 'localhost' &&
    host !== '127.0.0.1' &&
    !host.startsWith('192.168.') &&
    !host.startsWith('10.') &&
    !host.startsWith('172.')
  ) {
    return 'https://saferide-9s02.onrender.com';
  }
  const protocol = typeof window !== 'undefined' && window.location.protocol === 'https:' ? 'https:' : 'http:';
  return `${protocol}//${host}:8000`;
};

export const getWsBaseUrl = (): string => {
  const apiUrl = getApiBaseUrl();
  const cleanUrl = apiUrl.replace(/\/+$/, '');
  if (cleanUrl.startsWith('https://')) {
    return cleanUrl.replace('https://', 'wss://');
  }
  if (cleanUrl.startsWith('http://')) {
    return cleanUrl.replace('http://', 'ws://');
  }
  return `wss://${cleanUrl.replace(/^wss?:\/\//, '')}`;
};

export const getAuthToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(AUTH_TOKEN_KEY);
};

export const authFetch = async (input: string, init: RequestInit = {}): Promise<Response> => {
  const token = getAuthToken();
  const headers = new Headers(init.headers);
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  const res = await fetch(input, { ...init, headers });
  if (res.status === 401 && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('saferide:unauthorized'));
  }
  return res;
};

export const getVehicleRestUrl = (vehicleId: number = 1): string => {
  return `${getApiBaseUrl()}/api/vehicles/${vehicleId}`;
};

export const getVehicleWsUrl = (vehicleId: number = 1): string => {
  const base = `${getWsBaseUrl()}/api/ws/${vehicleId}`;
  const token = getAuthToken();
  return token ? `${base}?token=${encodeURIComponent(token)}` : base;
};
