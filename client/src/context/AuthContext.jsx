import { createContext, useContext, useEffect, useReducer } from 'react';
import { apiRequest } from '../api/client.js';

const TOKEN_KEY = 'duckboard_token';
const AuthContext = createContext(null);

const initialState = {
  user: null,
  token: localStorage.getItem(TOKEN_KEY) || null,
  loading: Boolean(localStorage.getItem(TOKEN_KEY)),
  sessionExpired: false,
};

function authReducer(state, action) {
  switch (action.type) {
    case 'AUTH_LOADING':
      return { ...state, loading: true };
    case 'AUTH_SUCCESS':
      return {
        ...state,
        user: action.payload.user,
        token: action.payload.token ?? state.token,
        loading: false,
        sessionExpired: false,
      };
    case 'AUTH_LOGOUT':
      return {
        ...state,
        user: null,
        token: null,
        loading: false,
        sessionExpired: Boolean(action.payload?.expired),
      };
    case 'AUTH_STOP_LOADING':
      return { ...state, loading: false };
    case 'CLEAR_EXPIRED':
      return { ...state, sessionExpired: false };
    default:
      return state;
  }
}

export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(authReducer, initialState);

  useEffect(() => {
    const handleUnauthorized = () => {
      localStorage.removeItem(TOKEN_KEY);
      dispatch({ type: 'AUTH_LOGOUT', payload: { expired: true } });
    };

    window.addEventListener('duckboard:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('duckboard:unauthorized', handleUnauthorized);
  }, []);

  useEffect(() => {
    if (!state.token) {
      dispatch({ type: 'AUTH_STOP_LOADING' });
      return;
    }

    const controller = new AbortController();
    apiRequest('/api/auth/me', { token: state.token, signal: controller.signal })
      .then((user) => {
        dispatch({ type: 'AUTH_SUCCESS', payload: { user, token: state.token } });
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        if (err.status === 401) {
          localStorage.removeItem(TOKEN_KEY);
          dispatch({ type: 'AUTH_LOGOUT', payload: { expired: true } });
        } else {
          dispatch({ type: 'AUTH_STOP_LOADING' });
        }
      });

    return () => controller.abort();
  }, [state.token]);

  const setSession = (user, token) => {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    }
    dispatch({ type: 'AUTH_SUCCESS', payload: { user, token } });
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    dispatch({ type: 'AUTH_LOGOUT' });
  };

  const updateUser = (user) => {
    dispatch({ type: 'AUTH_SUCCESS', payload: { user, token: state.token } });
  };

  const clearSessionNotice = () => {
    dispatch({ type: 'CLEAR_EXPIRED' });
  };

  return (
    <AuthContext.Provider
      value={{
        user: state.user,
        token: state.token,
        loading: state.loading,
        sessionExpired: state.sessionExpired,
        setSession,
        logout,
        updateUser,
        clearSessionNotice,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
