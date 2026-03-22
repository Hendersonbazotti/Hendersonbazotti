import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';

const AuthContext = createContext();

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// ============================================================
// HELPERS
// ============================================================

// Helper para decodificar JWT e verificar expiração
const isTokenExpired = (token) => {
  if (!token) return true;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const exp = payload.exp * 1000;
    // Margem de 30 segundos para evitar requests com token prestes a expirar
    return Date.now() >= (exp - 30000);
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

// Limpar dados de autenticação
const clearAuthData = () => {
  localStorage.removeItem('token');
  delete axios.defaults.headers.common['Authorization'];
};

// Configurar axios com token
const setupAxiosAuth = (token) => {
  if (token) {
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete axios.defaults.headers.common['Authorization'];
  }
};

// ============================================================
// AUTH PROVIDER
// ============================================================

export function AuthProvider({ children }) {
  // Estados principais
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  
  // Estado de carregamento - CRÍTICO para evitar flash de login
  // authReady = true significa que a verificação inicial foi concluída
  const [authReady, setAuthReady] = useState(false);
  
  // Ref para prevenir operações duplicadas
  const initRef = useRef(false);
  const logoutRef = useRef(false);

  // ============================================================
  // INICIALIZAÇÃO - Roda UMA vez no mount
  // ============================================================
  useEffect(() => {
    // Prevenir execução dupla (StrictMode)
    if (initRef.current) return;
    initRef.current = true;

    const initAuth = async () => {
      console.log('[AUTH] Iniciando verificação de sessão...');
      
      const savedToken = localStorage.getItem('token');
      
      // Caso 1: Sem token salvo
      if (!savedToken) {
        console.log('[AUTH] Nenhum token encontrado');
        setAuthReady(true);
        return;
      }
      
      // Caso 2: Token expirado
      if (isTokenExpired(savedToken)) {
        console.log('[AUTH] Token expirado, limpando...');
        clearAuthData();
        setAuthReady(true);
        return;
      }
      
      // Caso 3: Token válido - buscar usuário
      console.log('[AUTH] Token válido, buscando usuário...');
      setupAxiosAuth(savedToken);
      
      try {
        const response = await axios.get(`${API}/auth/me`);
        setToken(savedToken);
        setUser(response.data);
        
        // Configurar modo demo globalmente
        try {
          const { setDemoMode } = await import('@/config/axiosConfig');
          setDemoMode(response.data?.is_demo === true);
        } catch (e) {
          console.warn('[AUTH] Não foi possível configurar modo demo:', e);
        }
        
        console.log('[AUTH] Sessão restaurada com sucesso');
      } catch (error) {
        console.error('[AUTH] Falha ao restaurar sessão:', error.message);
        clearAuthData();
        // Não redirecionar aqui - deixar o PrivateRoute decidir
      } finally {
        setAuthReady(true);
      }
    };

    initAuth();
  }, []);

  // ============================================================
  // VERIFICAÇÃO PERIÓDICA DE TOKEN
  // ============================================================
  useEffect(() => {
    if (!token) return;
    
    const checkInterval = setInterval(() => {
      if (isTokenExpired(token)) {
        console.log('[AUTH] Token expirou durante a sessão');
        handleLogout(true);
      }
    }, 60000); // Verificar a cada 1 minuto
    
    return () => clearInterval(checkInterval);
  }, [token]);

  // ============================================================
  // INTERCEPTOR DE RESPOSTAS 401
  // ============================================================
  useEffect(() => {
    const interceptor = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401 && token) {
          console.log('[AUTH] Recebido 401 - sessão inválida');
          handleLogout(true);
        }
        return Promise.reject(error);
      }
    );
    
    return () => axios.interceptors.response.eject(interceptor);
  }, [token]);

  // ============================================================
  // LOGIN
  // ============================================================
  const login = async (email, password, panel = null) => {
    const payload = { email, password };
    if (panel) {
      payload.panel = panel;
    }
    
    const response = await axios.post(`${API}/auth/login`, payload);
    const { access_token, user: userData } = response.data;
    
    // Salvar e configurar
    localStorage.setItem('token', access_token);
    setupAxiosAuth(access_token);
    setToken(access_token);
    setUser(userData);
    
    // Configurar modo demo globalmente
    try {
      const { setDemoMode } = await import('@/config/axiosConfig');
      setDemoMode(userData?.is_demo === true);
    } catch (e) {
      console.warn('[AUTH] Não foi possível configurar modo demo:', e);
    }
    
    console.log(`[AUTH] Login OK. Expira em ${getTokenExpiresIn(access_token)} min`);
    
    // Retornar dados do usuário incluindo must_change_password
    return {
      ...userData,
      must_change_password: userData.must_change_password || false
    };
  };

  // ============================================================
  // CHANGE PASSWORD
  // ============================================================
  const changePassword = async (currentPassword, newPassword) => {
    const response = await axios.post(`${API}/auth/change-password`, {
      current_password: currentPassword,
      new_password: newPassword
    });
    
    // Atualizar user para refletir must_change_password = false
    if (user) {
      setUser({ ...user, must_change_password: false });
    }
    
    return response.data;
  };

  // ============================================================
  // LOGOUT
  // ============================================================
  const handleLogout = useCallback(async (redirect = true) => {
    // Prevenir múltiplos logouts
    if (logoutRef.current) return;
    logoutRef.current = true;
    
    const currentToken = token || localStorage.getItem('token');
    
    // Tentar invalidar no servidor (best effort)
    if (currentToken) {
      try {
        await axios.post(`${API}/auth/logout`, {}, {
          headers: { 'Authorization': `Bearer ${currentToken}` }
        });
      } catch (e) {
        // Ignorar erros - logout local continua
      }
    }
    
    // Limpar estado
    clearAuthData();
    setToken(null);
    setUser(null);
    
    logoutRef.current = false;
    
    console.log('[AUTH] Logout completo');
    
    if (redirect && window.location.pathname !== '/login') {
      window.location.href = '/login';
    }
  }, [token]);

  // ============================================================
  // REGISTER
  // ============================================================
  const register = async (userData) => {
    const response = await axios.post(`${API}/auth/register`, userData);
    const { access_token, user: newUser } = response.data;
    
    localStorage.setItem('token', access_token);
    setupAxiosAuth(access_token);
    setToken(access_token);
    setUser(newUser);
    
    return newUser;
  };

  // ============================================================
  // COMPUTED: isAuthenticated
  // Simples: tem token válido E tem user carregado
  // ============================================================
  const isAuthenticated = !!token && !!user && !isTokenExpired(token);

  // ============================================================
  // PROVIDER VALUE
  // ============================================================
  return (
    <AuthContext.Provider value={{ 
      user, 
      token, 
      loading: !authReady,  // loading = authReady invertido
      authReady,            // Novo: indica se init terminou
      login, 
      register, 
      logout: handleLogout,
      changePassword,
      isAuthenticated,
      mustChangePassword: user?.must_change_password || false,
      tokenExpiresIn: getTokenExpiresIn(token)
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
