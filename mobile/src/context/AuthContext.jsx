import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { jwtDecode } from 'jwt-decode';
import api from '../services/api';
import socketService from '../services/socket.service';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStoredUser();
  }, []);

  async function loadStoredUser() {
    try {
      const storedUser = await AsyncStorage.getItem('user');
      const token = await AsyncStorage.getItem('token');
      
      if (storedUser && token) {
        const userData = JSON.parse(storedUser);
        setUser(userData);
        socketService.connect(userData.id);
      }
    } catch (error) {
      console.error('Erro ao carregar usuário:', error);
    } finally {
      setLoading(false);
    }
  }

  async function login(email, password) {
    try {
      console.log('🔄 Tentando login...', email);
      
      const response = await api.post('/auth/login', { email, password });
      console.log('✅ Resposta:', response.data);
      
      const { token } = response.data;
      
      // Decodificar o token para extrair os dados do usuário
      const decoded = jwtDecode(token);
      console.log('✅ Token decodificado:', decoded);
      
      // Criar objeto de usuário
      const userData = {
        id: decoded.id,
        email: decoded.email,
        name: decoded.name || email.split('@')[0], // Nome temporário se não tiver no token
      };
      
      console.log('✅ Dados do usuário:', userData);
      
      await AsyncStorage.setItem('token', token);
      await AsyncStorage.setItem('user', JSON.stringify(userData));
      setUser(userData);
      
      socketService.connect(userData.id);
      
      return { success: true };
    } catch (error) {
      console.error('❌ Erro completo:', error);
      console.error('❌ Erro response:', error.response?.data);
      
      return { 
        success: false, 
        error: error.response?.data?.message || error.message || 'Erro ao fazer login' 
      };
    }
  }

  async function logout() {
    await AsyncStorage.multiRemove(['token', 'user']);
    setUser(null);
    socketService.disconnect();
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider');
  }
  return context;
}