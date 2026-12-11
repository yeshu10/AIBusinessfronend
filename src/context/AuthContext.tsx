import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { apiClient, authService } from "../services";
import type {
  AuthSession,
  LoginPayload,
  Permission,
  RegisterPayload,
  TokenPair,
  UserMembershipSummary,
  UserProfile,
} from "../types";

const TOKENS_STORAGE_KEY = "ayb_auth_tokens";
const ACTIVE_ORG_STORAGE_KEY = "ayb_active_org_id";

interface AuthContextValue {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  activeOrgId: string | null;
  activeMembership: UserMembershipSummary | null;
  setActiveOrgId: (orgId: string | null) => void;
  hasPermission: (permission: Permission) => boolean;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
  refreshProfile: () => Promise<UserProfile | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function readStoredTokens(): TokenPair | null {
  try {
    const raw = window.localStorage.getItem(TOKENS_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<TokenPair>;
    if (parsed.access_token && parsed.refresh_token) {
      return parsed as TokenPair;
    }
    return null;
  } catch {
    return null;
  }
}

function writeStoredTokens(tokens: TokenPair | null): void {
  if (!tokens) {
    window.localStorage.removeItem(TOKENS_STORAGE_KEY);
    return;
  }
  window.localStorage.setItem(TOKENS_STORAGE_KEY, JSON.stringify(tokens));
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [tokens, setTokens] = useState<TokenPair | null>(() => readStoredTokens());
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isInitializing, setIsInitializing] = useState<boolean>(() => Boolean(readStoredTokens()));
  const [activeOrgId, setActiveOrgIdState] = useState<string | null>(() =>
    window.localStorage.getItem(ACTIVE_ORG_STORAGE_KEY),
  );

  const tokensRef = useRef<TokenPair | null>(tokens);
  tokensRef.current = tokens;

  const setActiveOrgId = useCallback((orgId: string | null) => {
    setActiveOrgIdState(orgId);
    if (orgId) {
      window.localStorage.setItem(ACTIVE_ORG_STORAGE_KEY, orgId);
    } else {
      window.localStorage.removeItem(ACTIVE_ORG_STORAGE_KEY);
    }
  }, []);

  const clearSession = useCallback(() => {
    tokensRef.current = null;
    setTokens(null);
    setUser(null);
    writeStoredTokens(null);
    setActiveOrgId(null);
  }, [setActiveOrgId]);

  const applySession = useCallback(
    (session: AuthSession) => {
      tokensRef.current = session.tokens;
      setTokens(session.tokens);
      writeStoredTokens(session.tokens);
      setUser(session.user);

      setActiveOrgIdState((current) => {
        const stillValid =
          current && session.user.memberships.some((m) => m.organization_id === current);
        const nextOrgId = stillValid
          ? current
          : (session.user.memberships[0]?.organization_id ?? null);
        if (nextOrgId) {
          window.localStorage.setItem(ACTIVE_ORG_STORAGE_KEY, nextOrgId);
        } else {
          window.localStorage.removeItem(ACTIVE_ORG_STORAGE_KEY);
        }
        return nextOrgId;
      });
    },
    [],
  );

  const refreshAccessToken = useCallback(async (): Promise<string | null> => {
    const currentTokens = tokensRef.current;
    if (!currentTokens?.refresh_token) {
      clearSession();
      return null;
    }

    try {
      const session = await authService.refresh(currentTokens.refresh_token);
      applySession(session);
      return session.tokens.access_token;
    } catch {
      clearSession();
      return null;
    }
  }, [applySession, clearSession]);

  useEffect(() => {
    apiClient.configureAuth({
      getAccessToken: () => tokensRef.current?.access_token ?? null,
      refreshAccessToken,
    });

    return () => {
      apiClient.configureAuth(null);
    };
  }, [refreshAccessToken]);

  const refreshProfile = useCallback(async (): Promise<UserProfile | null> => {
    if (!tokensRef.current?.access_token) {
      return null;
    }
    const profile = await authService.getMe();
    setUser(profile);
    setActiveOrgIdState((current) => {
      const stillValid = current && profile.memberships.some((m) => m.organization_id === current);
      const nextOrgId = stillValid ? current : (profile.memberships[0]?.organization_id ?? null);
      if (nextOrgId) {
        window.localStorage.setItem(ACTIVE_ORG_STORAGE_KEY, nextOrgId);
      } else {
        window.localStorage.removeItem(ACTIVE_ORG_STORAGE_KEY);
      }
      return nextOrgId;
    });
    return profile;
  }, []);

  useEffect(() => {
    let active = true;
    async function bootstrapSession() {
      if (!tokensRef.current) {
        setIsInitializing(false);
        return;
      }

      try {
        const profile = await authService.getMe();
        if (!active) return;
        setUser(profile);
        setActiveOrgIdState((current) => {
          const stillValid =
            current && profile.memberships.some((m) => m.organization_id === current);
          const nextOrgId = stillValid
            ? current
            : (profile.memberships[0]?.organization_id ?? null);
          if (nextOrgId) {
            window.localStorage.setItem(ACTIVE_ORG_STORAGE_KEY, nextOrgId);
          } else {
            window.localStorage.removeItem(ACTIVE_ORG_STORAGE_KEY);
          }
          return nextOrgId;
        });
      } catch {
        if (active) {
          clearSession();
        }
      } finally {
        if (active) {
          setIsInitializing(false);
        }
      }
    }

    void bootstrapSession();
    return () => {
      active = false;
    };
  }, [clearSession]);

  const login = useCallback(
    async (payload: LoginPayload) => {
      const session = await authService.login(payload);
      applySession(session);
    },
    [applySession],
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      const session = await authService.register(payload);
      applySession(session);
    },
    [applySession],
  );

  const logout = useCallback(async () => {
    const currentRefresh = tokensRef.current?.refresh_token;
    clearSession();
    if (currentRefresh) {
      try {
        await authService.logout(currentRefresh);
      } catch {
        // Session is already cleared locally.
      }
    }
  }, [clearSession]);

  const logoutAll = useCallback(async () => {
    try {
      await authService.logoutAll();
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const activeMembership = useMemo(() => {
    if (!user || !activeOrgId) {
      return user?.memberships[0] ?? null;
    }
    return user.memberships.find((m) => m.organization_id === activeOrgId) ?? null;
  }, [activeOrgId, user]);

  const hasPermission = useCallback(
    (permission: Permission) => {
      if (!activeMembership) {
        return false;
      }
      return activeMembership.permissions.includes(permission);
    },
    [activeMembership],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user && tokens),
        isInitializing,
        activeOrgId: activeMembership?.organization_id ?? null,
        activeMembership,
        setActiveOrgId,
        hasPermission,
        login,
        register,
        logout,
        logoutAll,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return context;
}
