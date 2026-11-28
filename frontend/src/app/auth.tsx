import { createContext, useContext, useEffect, type PropsWithChildren } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError, result, setCSRF, type Schema } from '@/shared/api/client';
import {
  allowLocalAccount,
  clearLocalAccount,
  forgetIdentity,
  listDrafts,
  readIdentity,
  useOnline,
  writeIdentity,
} from '@/shared/lib/offline';

const key = ['session'];

type AuthContextValue = {
  session: Schema['Session'] | null | undefined;
  loading: boolean;
  error: unknown;
  reload: () => void;
  login: (credentials: Schema['Login']) => Promise<void>;
  register: (payload: Schema['Register']) => Promise<void>;
  setSession: (session: Schema['Session']) => void;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const cache = useQueryClient();
  const query = useQuery({
    queryKey: key,
    networkMode: 'always',
    queryFn: async ({ signal }) => {
      try {
        const response = await api.GET('/api/v1/auth/me', { signal });
        signal.throwIfAborted();
        const owner = cache.getQueryData<Schema['Session']>(key)?.user.id;
        if (response.response.status === 401) {
          cache.removeQueries({ predicate: (entry) => entry.queryKey[0] !== 'session' });
          await forgetIdentity().catch(() => undefined);
          setCSRF('');
          return null;
        }
        const session = result(response);
        if (owner && owner !== session.user.id) {
          cache.removeQueries({ predicate: (entry) => entry.queryKey[0] !== 'session' });
        }
        setCSRF(session.csrfToken);
        allowLocalAccount(session.user.id);
        void writeIdentity(session).catch(() => undefined);
        return session;
      } catch (err) {
        if (!(err instanceof TypeError)) throw err;
        const offline = await readIdentity().catch(() => undefined);
        if (!offline) throw err;
        setCSRF('');
        return { ...offline, csrfToken: '' };
      }
    },
    retry: false,
    staleTime: 30_000,
  });

  const online = useOnline();
  const offlineSession = Boolean(query.data && !query.data.csrfToken);
  const refetch = query.refetch;
  useEffect(() => {
    if (online && offlineSession) void refetch();
  }, [online, offlineSession, refetch]);

  function setSession(session: Schema['Session']) {
    setCSRF(session.csrfToken);
    cache.setQueryData(key, session);
    allowLocalAccount(session.user.id);
    void writeIdentity(session).catch(() => undefined);
  }

  async function login(credentials: Schema['Login']) {
    const session = result(await api.POST('/api/v1/auth/login', { body: credentials }));
    cache.removeQueries({ predicate: (entry) => entry.queryKey[0] !== 'session' });
    setSession(session);
  }

  async function register(payload: Schema['Register']) {
    const session = result(await api.POST('/api/v1/auth/register', { body: payload }));
    cache.removeQueries({ predicate: (entry) => entry.queryKey[0] !== 'session' });
    setSession(session);
  }

  async function logout() {
    if (!navigator.onLine || !query.data?.csrfToken) {
      throw new Error('Подключитесь к интернету, чтобы завершить сессию.');
    }
    const owner = query.data.user.id;
    const drafts = await listDrafts(owner).catch(() => []);
    if (
      drafts.some((draft) => draft.dirty) &&
      !window.confirm('Есть черновики, сохранённые только на этом устройстве. Выйти и удалить их?')
    ) {
      return;
    }
    const response = await api.POST('/api/v1/auth/logout');
    if (!response.response.ok && response.response.status !== 401) {
      throw new ApiError(response.response.status, response.error);
    }
    setCSRF('');
    await cache.cancelQueries();
    await clearLocalAccount(owner).catch(async () => {
      await forgetIdentity().catch(() => undefined);
    });
    cache.removeQueries({ predicate: (entry) => entry.queryKey[0] !== 'session' });
    cache.setQueryData(key, null);
  }

  return (
    <AuthContext.Provider
      value={{
        session: query.data,
        loading: query.isPending,
        error: query.error,
        reload: () => {
          void query.refetch();
        },
        login,
        register,
        setSession,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('AuthProvider is required.');
  return context;
}
