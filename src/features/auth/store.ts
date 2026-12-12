import { create } from 'zustand';
import { api, setRefresher, setToken } from '@/shared/api/client';
import { AuthResponseSchema, ProfileSchema, type Profile } from '@/shared/api/schemas';
import { getInitData, getStartParam } from '@/shared/tg/sdk';

type State = {
  status: 'loading' | 'ready' | 'error';
  profile: Profile | null;
  errorCode?: string;
  login: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  setBalance: (balance: number, bonus: number) => void;
  confirmAge: () => Promise<void>;
};

export const useAuth = create<State>((set, get) => ({
  status: 'loading',
  profile: null,

  async login() {
    try {
      const res = await api('POST', '/auth/telegram', AuthResponseSchema, {
        initData: getInitData(),
        ref_code: getStartParam(),
      });
      setToken(res.token);
      set({ status: 'ready', profile: res.profile });
    } catch (e) {
      set({ status: 'error', errorCode: e instanceof Error ? e.message : 'unknown' });
    }
  },

  async refreshProfile() {
    set({ profile: await api('GET', '/me', ProfileSchema) });
  },

  /** Баланс обновляется только событием сервера, локально ничего не пересчитываем. */
  setBalance(balance, bonus) {
    const p = get().profile;
    if (p) set({ profile: { ...p, balance, bonus_balance: bonus } });
  },

  async confirmAge() {
    set({ profile: await api('POST', '/me/age-confirm', ProfileSchema, {}) });
  },
}));

// При 401 клиент перелогинивается со свежим initData
setRefresher(async () => {
  await useAuth.getState().login();
  if (useAuth.getState().status !== 'ready') throw new Error('unauthorized');
});

