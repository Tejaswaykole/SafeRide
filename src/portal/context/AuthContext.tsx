import { createContext, useContext, useState, useEffect, useCallback, useRef, type ReactNode } from 'react';
import { AUTH_TOKEN_KEY, AUTH_USER_KEY, getApiBaseUrl, authFetch } from '../config/api';

export type UserRole = 'owner' | 'admin' | 'driver';

export interface AuthUser {
  id: number;
  username: string;
  full_name: string;
  role: UserRole;
  vehicle_id: number;
}

export interface VehicleDevice {
  id: number;
  device_id: string;
  vehicle_name: string;
  created_at?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isAdmin: boolean;
  isLoading: boolean;
  vehicles: VehicleDevice[];
  activeVehicleId: number;
  activeVehicle: VehicleDevice | null;
  setActiveVehicleId: (id: number) => void;
  refreshVehicles: () => Promise<void>;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, fullName: string, password: string, role: UserRole) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(AUTH_TOKEN_KEY));
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const saved = localStorage.getItem(AUTH_USER_KEY);
      return saved ? (JSON.parse(saved) as AuthUser) : null;
    } catch {
      return null;
    }
  });
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(localStorage.getItem(AUTH_TOKEN_KEY)));
  const [vehicles, setVehicles] = useState<VehicleDevice[]>([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState<number>(() => {
    const saved = localStorage.getItem('saferide_active_vehicle_id');
    return saved ? Number(saved) || 1 : 1;
  });

  const isAdmin = user?.role === 'owner' || user?.role === 'admin';
  const userRef = useRef<AuthUser | null>(user);
  userRef.current = user;
  const activeVehicleId = isAdmin ? selectedVehicleId : (user?.vehicle_id ?? 1);
  const activeVehicle =
    vehicles.find((v) => v.id === activeVehicleId) ??
    (vehicles.length > 0 ? vehicles[0] : null);

  const setActiveVehicleId = useCallback((id: number) => {
    setSelectedVehicleId(id);
    localStorage.setItem('saferide_active_vehicle_id', String(id));
  }, []);

  const refreshVehicles = useCallback(async () => {
    if (!token) return;
    try {
      const res = await authFetch(`${getApiBaseUrl()}/api/vehicles`);
      if (res.ok) {
        const list = await res.json();
        if (Array.isArray(list)) {
          setVehicles(list);
        }
      }
    } catch {
      // ignore offline
    }
  }, [token]);

  useEffect(() => {
    if (token && user?.id) {
      refreshVehicles();
    } else {
      setVehicles([]);
    }
  }, [token, user?.id, refreshVehicles]);

  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => logout();
    window.addEventListener('saferide:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('saferide:unauthorized', handleUnauthorized);
  }, [logout]);

  useEffect(() => {
    if (!token) {
      return;
    }
    if (token === 'demo-local-token') {
      setIsLoading(false);
      return;
    }
    let cancelled = false;
    authFetch(`${getApiBaseUrl()}/api/auth/me`)
      .then(async (res) => {
        if (res.status === 404 && userRef.current) {
          return;
        }
        if (!res.ok) {
          throw new Error('Session expired');
        }
        const me: AuthUser = await res.json();
        if (!cancelled) {
          setUser(me);
          localStorage.setItem(AUTH_USER_KEY, JSON.stringify(me));
        }
      })
      .catch(() => {
        if (!cancelled) {
          logout();
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [token, logout]);

  const applyAuthSession = useCallback((accessToken: string, authUser: AuthUser) => {
    localStorage.setItem(AUTH_TOKEN_KEY, accessToken);
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(authUser));
    setToken(accessToken);
    setUser(authUser);
    setIsLoading(false);
  }, []);

  const parseAuthError = (detail: unknown, fallback: string): string => {
    if (typeof detail === 'string' && detail.trim()) {
      return detail;
    }
    if (Array.isArray(detail) && detail.length > 0) {
      const first = detail[0];
      if (first && typeof first === 'object' && 'msg' in first && typeof first.msg === 'string') {
        return first.msg;
      }
    }
    return fallback;
  };

  const login = useCallback(
    async (username: string, password: string) => {
      const res = await fetch(`${getApiBaseUrl()}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      let data: { detail?: unknown; access_token?: string; user?: AuthUser } = {};
      try {
        data = await res.json();
      } catch {
        data = {};
      }

      const isNotFound =
        res.status === 404 ||
        (!res.ok && String(data?.detail || '').toLowerCase() === 'not found');

      if (isNotFound) {
        const uname = username.trim().toLowerCase();
        const storedAccountsRaw = localStorage.getItem('saferide_local_accounts');
        const storedAccounts: Array<AuthUser & { password: string }> = storedAccountsRaw
          ? JSON.parse(storedAccountsRaw)
          : [];
        const matchedLocal = storedAccounts.find(
          (a) => a.username.toLowerCase() === uname && a.password === password
        );

        if (matchedLocal) {
          const { password: _pw, ...safeUser } = matchedLocal;
          applyAuthSession('demo-local-token', safeUser);
          return;
        }
        if (uname === 'owner' && password === 'owner123') {
          applyAuthSession('demo-local-token', {
            id: 1,
            username: 'owner',
            full_name: 'Utkarsha Waykole',
            role: 'owner',
            vehicle_id: 1,
          });
          return;
        }
        if (uname === 'driver' && password === 'driver123') {
          applyAuthSession('demo-local-token', {
            id: 2,
            username: 'driver',
            full_name: 'Tejas Waykole',
            role: 'driver',
            vehicle_id: 1,
          });
          return;
        }
        throw new Error('Incorrect username or password');
      }

      if (!res.ok || !data.access_token || !data.user) {
        throw new Error(parseAuthError(data.detail, 'Invalid credentials'));
      }
      applyAuthSession(data.access_token, data.user);
    },
    [applyAuthSession],
  );

  const register = useCallback(
    async (username: string, fullName: string, password: string, role: UserRole) => {
      const res = await fetch(`${getApiBaseUrl()}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          full_name: fullName.trim(),
          password,
          role,
        }),
      });

      if (res.status === 404) {
        const storedAccountsRaw = localStorage.getItem('saferide_local_accounts');
        const storedAccounts: Array<AuthUser & { password: string }> = storedAccountsRaw
          ? JSON.parse(storedAccountsRaw)
          : [];
        const newAccount: AuthUser & { password: string } = {
          id: Date.now(),
          username: username.trim(),
          full_name: fullName.trim(),
          role,
          vehicle_id: 1,
          password,
        };
        storedAccounts.push(newAccount);
        localStorage.setItem('saferide_local_accounts', JSON.stringify(storedAccounts));
        const { password: _pw, ...safeUser } = newAccount;
        applyAuthSession('demo-local-token', safeUser);
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(parseAuthError(data.detail, 'Registration failed'));
      }
      applyAuthSession(data.access_token, data.user);
    },
    [applyAuthSession],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAdmin,
        isLoading,
        vehicles,
        activeVehicleId,
        activeVehicle,
        setActiveVehicleId,
        refreshVehicles,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
