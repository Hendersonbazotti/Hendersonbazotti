import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const AuthContext = createContext();

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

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

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(() => {
    const savedToken = localStorage.getItem('token');
    // Verificar se token existe e não expirou
    if (savedToken && !isTokenExpired(savedToken)) {
      return savedToken;
    }
    // Limpar token expirado
    localStorage.removeItem('token');
    return null;
  });

  // Função de logout completo
  const logout = useCallback(() => {
    // Limpar localStorage completamente
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('panel');
    
    // Limpar sessionStorage também
    sessionStorage.clear();
    
    // Limpar estado
    setToken(null);
    setUser(null);
    
    // Remover header de autorização
    delete axios.defaults.headers.common['Authorization'];
    
    console.log('Logout completo - sessão limpa');
  }, []);

  // Verificar token periodicamente
  useEffect(() => {
    if (!token) return;
    
    // Verificar a cada 1 minuto
    const checkToken = setInterval(() => {
      if (isTokenExpired(token)) {
        console.log('Token expirado - fazendo logout automático');
        logout();
      }
    }, 60000);
    
    return () => clearInterval(checkToken);
  }, [token, logout]);

  // Buscar usuário quando token mudar
  useEffect(() => {
    const fetchUser = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      
      // Verificar se token expirou antes de fazer request
      if (isTokenExpired(token)) {
        console.log('Token expirado ao inicializar');
        logout();
        setLoading(false);
        return;
      }
      
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      
      try {
        const response = await axios.get(`${API}/auth/me`);
        setUser(response.data);
      } catch (error) {
        console.error('Falha ao buscar usuário:', error);
        // Token inválido ou expirado no servidor
        if (error.response?.status === 401) {
          logout();
        }
      } finally {
        setLoading(false);
      }
    };
    
    fetchUser();
  }, [token, logout]);

  const login = async (email, password, panel = null) => {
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
    
    console.log(`Login bem-sucedido. Token expira em ${getTokenExpiresIn(access_token)} minutos`);
    
    return userData;
  };

  const register = async (userData) => {
    const response = await axios.post(`${API}/auth/register`, userData);
    const { access_token, user: newUser } = response.data;
    
    localStorage.setItem('token', access_token);
    setToken(access_token);
    setUser(newUser);
    axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
    
    return newUser;
  };

  // Verificar se usuário está autenticado
  const isAuthenticated = !!token && !!user && !isTokenExpired(token);

  return (
    <AuthContext.Provider value={{ 
      user, 
      token, 
      loading, 
      login, 
      register, 
      logout,
      isAuthenticated,
      tokenExpiresIn: getTokenExpiresIn(token)
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
