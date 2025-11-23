import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useRealtime } from '../hooks/useRealtime';
import api from '../services/api';

import DeviceCard from '../components/DeviceCard';
import ModeCard from '../components/ModeCard';
import logoJarvis from '../../assets/jarvis-logo.png';
import { Image } from 'react-native';


export default function DashboardScreen() {
  const { user, logout } = useAuth();
  const [devices, setDevices] = useState([]);
  const [modes, setModes] = useState([]);
  const [activeMode, setActiveMode] = useState(null);
  const [insights, setInsights] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  // Sincronização em tempo real (PROTEGIDA)
  useRealtime('device_updated', (data) => {
    if (!data?.device?.id) return;
    
    setDevices(prev => {
      if (!Array.isArray(prev)) return [];
      return prev.map(d => d?.id === data.device.id ? data.device : d);
    });
  });

  useRealtime('mode_activated', (data) => {
    if (data?.mode) setActiveMode(data.mode);
    if (data?.devices) setDevices(Array.isArray(data.devices) ? data.devices : []);
    });

    useRealtime('mode_deactivated', (data) => {
    setActiveMode(null);
    if (data?.devices) setDevices(Array.isArray(data.devices) ? data.devices : []);
  });


  async function loadData() {
    try {
      const [devicesRes, modesRes] = await Promise.all([
        api.get('/devices'),
        api.get('/life-modes'),
      ]);

      setDevices(Array.isArray(devicesRes.data) ? devicesRes.data : []);
      setModes(Array.isArray(modesRes.data) ? modesRes.data : []);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      setDevices([]);
      setModes([]);
    }
  }

  async function onRefresh() {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }

  async function handleToggleDevice(device) {
    if (!device?.id) {
      Alert.alert('Erro', 'Dispositivo inválido');
      return;
    }

    try {
      const newStatus = device.status === 'on' ? 'off' : 'on';
      
      // Atualizar UI
      setDevices(prev => 
        Array.isArray(prev)
          ? prev.map(d => d?.id === device.id ? {...d, status: newStatus} : d)
          : []
      );
      
      // Atualizar servidor
      await api.put(`/devices/${device.id}`, { status: newStatus });
      
    } catch (error) {
      console.error('Erro ao alterar dispositivo:', error);
      Alert.alert('Erro', 'Não foi possível alterar o dispositivo');
      await loadData();
    }
  }

  async function handleActivateMode(mode) {
  if (!mode?.id) return;
  
  try {
    const isActive = activeMode?.id === mode.id;
    
    console.log('🔵 handleActivateMode chamado');
    console.log('🔵 Mode ID:', mode.id);
    console.log('🔵 Mode name:', mode.name);
    console.log('🔵 Is active?', isActive);

    if (isActive) {
      // DESATIVAR modo
      console.log('🔴 Desativando modo:', mode.name);
      const response = await api.post(`/life-modes/${mode.id}/deactivate`);
      console.log('🔴 Resposta:', response.data);
      
      // Atualizar dispositivos com a resposta
      if (response.data?.devices) {
        setDevices(response.data.devices);
      }
      
      setActiveMode(null);
      Alert.alert('Modo Desativado', `${mode.name} foi desativado. Câmera permanece ligada.`);
      
    } else {
      // ATIVAR modo
      console.log('🟢 Ativando modo:', mode.name);
      const response = await api.post(`/life-modes/${mode.id}/activate`);
      console.log('🟢 Resposta:', response.data);
      
      // Atualizar dispositivos com a resposta
      if (response.data?.devices) {
        console.log('🟢 Atualizando devices:', response.data.devices.length);
        setDevices(response.data.devices);
      }
      
      setActiveMode(mode);
      Alert.alert('Modo Ativado', `${mode.name} está ativo!`);
    }
    
  } catch (error) {
    console.error('❌ Erro ao alternar modo:', error);
     console.error('❌ Response:', error.response?.data);
    Alert.alert('Erro', 'Não foi possível alternar o modo');
  }
}

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
              {/* Header */}
      <View style={styles.header}>
        <Image source={logoJarvis} style={styles.logoHeader} />

        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={styles.greeting}>
          Olá, {user?.name?.split(' ')[0]}
        </Text>

          <Text style={styles.subtitle}>
            {devices.length} dispositivos conectados
          </Text>
        </View>

        <TouchableOpacity onPress={logout} style={styles.logoutButton}>
          <Ionicons name="log-out-outline" size={24} color="#EF4444" />
        </TouchableOpacity>
      </View>

        {/* Insights */}
        {insights && (
          <View style={styles.insightsContainer}>
            <View style={[styles.insightCard, styles.insightGreen]}>
              <Ionicons name="leaf" size={24} color="#10B981" />
              <Text style={styles.insightValue}>
                R$ {insights.energy_saved?.toFixed(2) || '0.00'}
              </Text>
              <Text style={styles.insightLabel}>Economia</Text>
            </View>

            <View style={[styles.insightCard, styles.insightBlue]}>
              <Ionicons name="trending-up" size={24} color="#3B82F6" />
              <Text style={styles.insightValue}>
                {insights.productivity_score || 0}%
              </Text>
              <Text style={styles.insightLabel}>Produtividade</Text>
            </View>

            <View style={[styles.insightCard, styles.insightPurple]}>
              <Ionicons name="moon" size={24} color="#8B5CF6" />
              <Text style={styles.insightValue}>
                {insights.avg_sleep || '7h20'}
              </Text>
              <Text style={styles.insightLabel}>Sono</Text>
            </View>
          </View>
        )}

        {/* Modos de Vida */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Modos de Vida</Text>
          <View style={styles.modesGrid}>
            {modes
              .filter(m => m && m.id)
              .map(mode => (
                <ModeCard
                  key={mode.id}
                  mode={mode}
                  isActive={activeMode?.id === mode.id}
                  onPress={() => handleActivateMode(mode)}
                />
              ))
            }
          </View>
        </View>

        {/* Dispositivos */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Ecossistema ({devices.filter(d => d?.status === 'on').length}/{devices.length} ativos)
          </Text>
          
          {!devices || devices.length === 0 ? (
            <Text style={styles.emptyText}>
              Nenhum dispositivo encontrado
            </Text>
          ) : (
            devices
              .filter(d => d && d.id)
              .map(device => (
                <DeviceCard
                  key={device.id}
                  device={device}
                  onToggle={handleToggleDevice}
                />
              ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0A', // fundo mais escuro e metálico
  },
  scrollView: {
    flex: 1,
  },
 header: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  paddingHorizontal: 20,
  paddingTop: 10,
  paddingBottom: 15,
  marginBottom: 20,
  backgroundColor: '#0B1120', // fundo estilo JARVIS
  borderBottomWidth: 1,
  borderBottomColor: '#1E293B',
  shadowColor: '#00FFFF',
  shadowOpacity: 0.3,
  shadowRadius: 8,
  elevation: 5,
},

logoHeader: {
  width: 50,
  height: 50,
  resizeMode: 'contain',
  shadowColor: '#00FFFF',
  shadowOpacity: 0.6,
  shadowRadius: 6,
},

  greeting: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFD700', // dourado Stark
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#C0C0C0',
  },
  logoutButton: {
    padding: 8,
    backgroundColor: '#C8102E20',
    borderRadius: 10,
  },
  insightsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 24,
  },
  insightCard: {
    flex: 1,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    shadowColor: '#FFD700',
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
  },
  insightGreen: {
    backgroundColor: '#330000',
    borderColor: '#C8102E',
  },
  insightBlue: {
    backgroundColor: '#4B0000',
    borderColor: '#FFD700',
  },
  insightPurple: {
    backgroundColor: '#660000',
    borderColor: '#FF3131',
  },
  insightValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFD700',
    marginTop: 8,
  },
  insightLabel: {
    fontSize: 12,
    color: '#B0B0B0',
    marginTop: 4,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#C8102E',
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#FFD700',
    paddingLeft: 8,
  },
  modesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  emptyText: {
    color: '#B0B0B0',
    textAlign: 'center',
    marginTop: 20,
    fontSize: 14,
  },
});
