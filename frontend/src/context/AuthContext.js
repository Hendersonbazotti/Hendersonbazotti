import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';

const AuthContext = createContext();

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Chave para marcar logout ativo (previne reentrada)
const LOGOUT_FLAG_KEY = 'nr1_logout_in_progress';

// Helper para decodificar JWT e verificar expiração
const isTokenExpired = (token) => {
  if (!token) return true;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const exp = payload.exp * 1000; // Converter para milliseconds
    return Date.now() >= exp;
  } catch (e) {
    return true;
  }
};

// Helper para obter tempo restante do token (em minutos)
const getTokenExpiresIn = (token) => {
  if (!token) return 0;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const exp = payload.exp * 1000;
    const remaining = exp - Date.now();
    return Math.max(0, Math.floor(remaining / 60000));
  } catch (e) {
    return 0;
  }
};

// Limpar TODOS os dados de autenticação do navegador
const clearAllAuthData = () => {
  // Lista completa de chaves relacionadas à autenticação
  const authKeys = [
    'token',
    'user',
    'panel',
    'nr1_user',
    'nr1_token',
    'auth_token',
    'access_token',
    'refresh_token',
    'session',
    'nr1_session',
    LOGOUT_FLAG_KEY
  ];
  
  // Limpar localStorage
  authKeys.forEach(key => localStorage.removeItem(key));
  
  // Limpar sessionStorage completamente
  sessionStorage.clear();
  
  // Remover header de autorização do axios
  delete axios.defaults.headers.common['Authorization'];
  
  console.log('[AUTH] Todos os dados de autenticação foram limpos');
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(() => {
    // Verificar se logout foi solicitado antes de carregar a página
    if (sessionStorage.getItem(LOGOUT_FLAG_KEY) === 'true') {
      clearAllAuthData();
      return null;
    }
    
    const savedToken = localStorage.getItem('token');
    // Verificar se token existe e não expirou
    if (savedToken && !isTokenExpired(savedToken)) {
      return savedToken;
    }
    // Limpar token expirado
    clearAllAuthData();
    return null;
  });
  
  // Ref para prevenir múltiplos logouts simultâneos
  const logoutInProgress = useRef(false);

  // Função de logout completo - chama backend e limpa tudo
  const logout = useCallback(async (redirectToLogin = true) => {
    // Prevenir múltiplos logouts simultâneos
    if (logoutInProgress.current) {
      console.log('[AUTH] Logout já em progresso, ignorando chamada duplicada');
      return;
    }
    
    logoutInProgress.current = true;
    
    // Marcar que logout está em progresso (persiste em refresh)
    sessionStorage.setItem(LOGOUT_FLAG_KEY, 'true');
    
    const currentToken = token || localStorage.getItem('token');
    
    // Chamar endpoint de logout no backend (invalidar token no servidor)
    if (currentToken) {
      try {
        await axios.post(`${API}/auth/logout`, {}, {
          headers: { 'Authorization': `Bearer ${currentToken}` }
        });
        console.log('[AUTH] Token invalidado no servidor');
      } catch (error) {
        // Mesmo se falhar, continuar com logout local
        console.warn('[AUTH] Falha ao invalidar token no servidor:', error.message);
      }
    }
    
    // Limpar TODOS os dados de autenticação
    clearAllAuthData();
    
    // Limpar estado React
    setToken(null);
    setUser(null);
    
    logoutInProgress.current = false;
    
    console.log('[AUTH] Logout completo - sessão totalmente limpa');
    
    // Redirecionar para login se solicitado
    if (redirectToLogin && window.location.pathname !== '/login') {
      window.location.href = '/login';
    }
  }, [token]);

  // Verificar token periodicamente
  useEffect(() => {
    if (!token) return;
    
    // Verificar a cada 30 segundos (mais frequente para segurança)
    const checkToken = setInterval(() => {
      if (isTokenExpired(token)) {
        console.log('[AUTH] Token expirado - fazendo logout automático');
        logout(true);
      }
    }, 30000);
    
    return () => clearInterval(checkToken);
  }, [token, logout]);

  // Buscar usuário quando token mudar
  useEffect(() => {
    const fetchUser = async () => {
      // Verificar flag de logout antes de buscar usuário
      if (sessionStorage.getItem(LOGOUT_FLAG_KEY) === 'true') {
        clearAllAuthData();
        setToken(null);
        setUser(null);
        setLoading(false);
        return;
      }
      
      if (!token) {
        setLoading(false);
        return;
      }
      
      // Verificar se token expirou antes de fazer request
      if (isTokenExpired(token)) {
        console.log('[AUTH] Token expirado ao inicializar');
        logout(true);
        setLoading(false);
        return;
      }
      
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      
      try {
        const response = await axios.get(`${API}/auth/me`);
        setUser(response.data);
        // Limpar flag de logout se login foi bem-sucedido
        sessionStorage.removeItem(LOGOUT_FLAG_KEY);
      } catch (error) {
        console.error('[AUTH] Falha ao buscar usuário:', error);
        // Token inválido ou expirado no servidor
        if (error.response?.status === 401) {
          logout(true);
        }
      } finally {
        setLoading(false);
      }
    };
    
    fetchUser();
  }, [token, logout]);

  const login = async (email, password, panel = null) => {
    // Limpar qualquer flag de logout anterior
    sessionStorage.removeItem(LOGOUT_FLAG_KEY);
    
    const payload = { email, password };
    if (panel) {
      payload.panel = panel;
    }
    
    const response = await axios.post(`${API}/auth/login`, payload);
    const { access_token, user: userData } = response.data;
    
    // Salvar token
    localStorage.setItem('token', access_token);
    setToken(access_token);
    setUser(userData);
    axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
    
    console.log(`[AUTH] Login bem-sucedido. Token expira em ${getTokenExpiresIn(access_token)} minutos`);
    
    return userData;
  };

  const register = async (userData) => {
    // Limpar qualquer flag de logout anterior
    sessionStorage.removeItem(LOGOUT_FLAG_KEY);
    
    const response = await axios.post(`${API}/auth/register`, userData);
    const { access_token, user: newUser } = response.data;
    
    localStorage.setItem('token', access_token);
    setToken(access_token);
    setUser(newUser);
    axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
    
    return newUser;
  };

  // Verificar se usuário está autenticado (verificação rigorosa)
  const isAuthenticated = (() => {
    // Se logout em progresso, não autenticado
    if (sessionStorage.getItem(LOGOUT_FLAG_KEY) === 'true') {
      return false;
    }
    // Deve ter token válido e usuário carregado
    return !!token && !!user && !isTokenExpired(token);
  })();

  // Função para forçar revalidação da sessão
  const revalidateSession = useCallback(async () => {
    const currentToken = token || localStorage.getItem('token');
    
    if (!currentToken || isTokenExpired(currentToken)) {
      logout(true);
      return false;
    }
    
    try {
      axios.defaults.headers.common['Authorization'] = `Bearer ${currentToken}`;
      const response = await axios.get(`${API}/auth/me`);
      setUser(response.data);
      return true;
    } catch (error) {
      console.error('[AUTH] Revalidação falhou:', error);
      logout(true);
      return false;
    }
  }, [token, logout]);

  return (
    <AuthContext.Provider value={{ 
      user, 
      token, 
      loading, 
      login, 
      register, 
      logout,
      isAuthenticated,
      revalidateSession,
      tokenExpiresIn: getTokenExpiresIn(token)
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
