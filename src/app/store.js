import { configureStore, createSlice } from '@reduxjs/toolkit';

// Access token lives in memory only (specs/architecture.md §5). Refresh token
// is server-set as httpOnly cookie in future work; for M-01 we just hold it
// in-memory alongside so the axios interceptor can send it on refresh.
const authSlice = createSlice({
  name: 'auth',
  initialState: { accessToken: null, refreshToken: null, user: null, organization: null },
  reducers: {
    setSession(state, action) {
      const { access_token, refresh_token, user, organization } = action.payload;
      state.accessToken = access_token ?? state.accessToken;
      state.refreshToken = refresh_token ?? state.refreshToken;
      // The same person's record is merged, so one without `permissions`
      // (e.g. from saving My profile) keeps the ones /auth/me gave. Someone
      // else's replaces it.
      if (user) {
        const samePerson = state.user && String(state.user.id) === String(user.id);
        state.user = samePerson ? { ...state.user, ...user } : user;
      }
      state.organization = organization ?? state.organization;
    },
    setAccessToken(state, action) {
      state.accessToken = action.payload;
    },
    clearSession(state) {
      state.accessToken = null;
      state.refreshToken = null;
      state.user = null;
      state.organization = null;
    }
  }
});

// currentAppId lives in localStorage so the picker survives reload — see
// design.md §6. appList is fetched after login (see hooks/useApplications).
const LS_KEY = 'dpdp.currentAppId';
const initialSession = {
  currentAppId: (typeof localStorage !== 'undefined' && localStorage.getItem(LS_KEY)) || null,
  appList: [],
  loaded: false
};

const sessionSlice = createSlice({
  name: 'session',
  initialState: initialSession,
  reducers: {
    setCurrentApp(state, action) {
      state.currentAppId = action.payload || null;
      if (typeof localStorage !== 'undefined') {
        if (action.payload) localStorage.setItem(LS_KEY, action.payload);
        else localStorage.removeItem(LS_KEY);
      }
    },
    setAppList(state, action) {
      state.appList = action.payload || [];
      state.loaded = true;
      // Default selection: first app if none picked or picked app no longer exists.
      // No applications at all: forget the saved one (it was another database's).
      if (state.appList.length === 0) {
        state.currentAppId = null;
        if (typeof localStorage !== 'undefined') localStorage.removeItem(LS_KEY);
      } else {
        const exists = state.appList.some((a) => a.id === state.currentAppId);
        if (!exists) {
          state.currentAppId = state.appList[0].id;
          if (typeof localStorage !== 'undefined') localStorage.setItem(LS_KEY, state.currentAppId);
        }
      }
    },
    clearAppSession(state) {
      state.currentAppId = null;
      state.appList = [];
      state.loaded = false;
      if (typeof localStorage !== 'undefined') localStorage.removeItem(LS_KEY);
    }
  }
});

export const { setSession, setAccessToken, clearSession } = authSlice.actions;
export const { setCurrentApp, setAppList, clearAppSession } = sessionSlice.actions;

export const store = configureStore({
  reducer: {
    auth: authSlice.reducer,
    session: sessionSlice.reducer
  }
});
