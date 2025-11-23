import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  StyleSheet,
  RefreshControl,
  TouchableOpacity,
  Alert,
  Dimensions,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../context/AuthContext';
import { useRealtime } from '../hooks/useRealtime';
import api from '../services/api';
import DeviceCard from '../components/DeviceCard';
import { Image } from 'react-native';
import logoJarvis from '../../assets/jarvis-logo.png';

const { width } = Dimensions.get('window');

export default function DevicesScreen() {
  const { user } = useAuth();
  const [devices, setDevices] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all'); // all, on, off, byType
  const [searchQuery, setSearchQuery] = useState('');
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    loadDevices();
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, []);

  // Sincronização em tempo real
  useRealtime('device_updated', (data) => {
    if (!data?.device?.id) return;
    
    setDevices(prev => {
      if (!Array.isArray(prev)) return [];
      return prev.map(d => d?.id === data.device.id ? data.device : d);
    });
  });

  async function loadDevices() {
    try {
      const response = await api.get('/devices');
      setDevices(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Erro ao carregar dispositivos:', error);
      setDevices([]);
    }
  }

  async function onRefresh() {
    setRefreshing(true);
    await loadDevices();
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
      await loadDevices();
    }
  }

  // Agrupar devices por tipo
  const devicesByType = devices.reduce((acc, device) => {
    if (!device?.type) return acc;
    if (!acc[device.type]) acc[device.type] = [];
    acc[device.type].push(device);
    return acc;
  }, {});

  // Filtrar devices
  const filteredDevices = devices.filter(device => {
    if (!device?.id) return false;
    
    // Filtro por status
    if (filter === 'on' && device.status !== 'on') return false;
    if (filter === 'off' && device.status !== 'off') return false;
    
    // Filtro por busca
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchesName = device.name?.toLowerCase().includes(query);
      const matchesLocation = device.location?.toLowerCase().includes(query);
      const matchesType = typeLabels[device.type]?.toLowerCase().includes(query);
      if (!matchesName && !matchesLocation && !matchesType) return false;
    }
    
    return true;
  });

  const typeLabels = {
    light: 'Iluminação',
    climate: 'Climatização',
    security: 'Segurança',
    entertainment: 'Entretenimento',
    appliance: 'Eletrodomésticos',
  };

  const activeCount = devices.filter(d => d?.status === 'on').length;
  const totalCount = devices.length;
  const healthAverage = devices.length > 0
    ? Math.round(devices.reduce((sum, d) => sum + (d.health_score || 0), 0) / devices.length)
    : 0;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Animated.View style={[styles.animatedContainer, { opacity: fadeAnim }]}>
        <ScrollView
          style={styles.scrollView}
          refreshControl={
            <RefreshControl 
              refreshing={refreshing} 
              onRefresh={onRefresh}
              tintColor="#FFD700"
              colors={['#FFD700']}
            />
          }
          showsVerticalScrollIndicator={false}
        >
          {/* Header com Gradiente */}
          <LinearGradient
            colors={['#0B1120', '#0A0A0A']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.headerGradient}
          >
            <View style={styles.header}>
              <View style={styles.headerTop}>
                <Image source={logoJarvis} style={styles.logoHeader} />
                <View style={styles.headerTextContainer}>
                  <Text style={styles.greeting}>
                    Dispositivos
                  </Text>
                  <View style={styles.statusBadge}>
                    <View style={[styles.statusDot, { backgroundColor: '#10B981' }]} />
                    <Text style={styles.subtitle}>
                      {activeCount}/{totalCount} ativos
                    </Text>
                  </View>
                </View>
              </View>
              
              {/* Barra de Busca */}
              <View style={styles.searchContainer}>
                <Ionicons name="search" size={20} color="#9CA3AF" style={styles.searchIcon} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Buscar dispositivos..."
                  placeholderTextColor="#6B7280"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchQuery('')}>
                    <Ionicons name="close-circle" size={20} color="#9CA3AF" />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </LinearGradient>

          {/* Filtros com Design Melhorado */}
          <View style={styles.filtersContainer}>
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filtersScroll}
            >
              <TouchableOpacity
                style={[styles.filterButton, filter === 'all' && styles.filterButtonActive]}
                onPress={() => setFilter('all')}
                activeOpacity={0.7}
              >
                <Ionicons 
                  name="apps" 
                  size={18} 
                  color={filter === 'all' ? '#FFD700' : '#9CA3AF'} 
                />
                <Text style={[styles.filterText, filter === 'all' && styles.filterTextActive]}>
                  Todos
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.filterButton, filter === 'on' && styles.filterButtonActive]}
                onPress={() => setFilter('on')}
                activeOpacity={0.7}
              >
                <Ionicons 
                  name="checkmark-circle" 
                  size={18} 
                  color={filter === 'on' ? '#10B981' : '#9CA3AF'} 
                />
                <Text style={[styles.filterText, filter === 'on' && styles.filterTextActive]}>
                  Ativos
                </Text>
                {filter === 'on' && (
                  <View style={styles.filterBadge}>
                    <Text style={styles.filterBadgeText}>{activeCount}</Text>
                  </View>
                )}
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.filterButton, filter === 'off' && styles.filterButtonActive]}
                onPress={() => setFilter('off')}
                activeOpacity={0.7}
              >
                <Ionicons 
                  name="close-circle" 
                  size={18} 
                  color={filter === 'off' ? '#EF4444' : '#9CA3AF'} 
                />
                <Text style={[styles.filterText, filter === 'off' && styles.filterTextActive]}>
                  Inativos
                </Text>
                {filter === 'off' && (
                  <View style={styles.filterBadge}>
                    <Text style={styles.filterBadgeText}>{totalCount - activeCount}</Text>
                  </View>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>

          {/* Estatísticas Rápidas com Design Melhorado */}
          <View style={styles.statsContainer}>
            <TouchableOpacity style={styles.statCard} activeOpacity={0.8}>
              <LinearGradient
                colors={['#1F2937', '#111827']}
                style={styles.statCardGradient}
              >
                <View style={[styles.statIconContainer, { backgroundColor: '#FFD70020' }]}>
                  <Ionicons name="bulb" size={28} color="#FFD700" />
                </View>
                <Text style={styles.statValue}>{devicesByType.light?.length || 0}</Text>
                <Text style={styles.statLabel}>Iluminação</Text>
                <View style={styles.statBar}>
                  <View style={[styles.statBarFill, { 
                    width: `${((devicesByType.light?.length || 0) / totalCount) * 100}%`,
                    backgroundColor: '#FFD700'
                  }]} />
                </View>
              </LinearGradient>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.statCard} activeOpacity={0.8}>
              <LinearGradient
                colors={['#1F2937', '#111827']}
                style={styles.statCardGradient}
              >
                <View style={[styles.statIconContainer, { backgroundColor: '#06B6D420' }]}>
                  <Ionicons name="thermometer" size={28} color="#06B6D4" />
                </View>
                <Text style={styles.statValue}>{devicesByType.climate?.length || 0}</Text>
                <Text style={styles.statLabel}>Climatização</Text>
                <View style={styles.statBar}>
                  <View style={[styles.statBarFill, { 
                    width: `${((devicesByType.climate?.length || 0) / totalCount) * 100}%`,
                    backgroundColor: '#06B6D4'
                  }]} />
                </View>
              </LinearGradient>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.statCard} activeOpacity={0.8}>
              <LinearGradient
                colors={['#1F2937', '#111827']}
                style={styles.statCardGradient}
              >
                <View style={[styles.statIconContainer, { backgroundColor: '#C8102E20' }]}>
                  <Ionicons name="lock-closed" size={28} color="#C8102E" />
                </View>
                <Text style={styles.statValue}>{devicesByType.security?.length || 0}</Text>
                <Text style={styles.statLabel}>Segurança</Text>
                <View style={styles.statBar}>
                  <View style={[styles.statBarFill, { 
                    width: `${((devicesByType.security?.length || 0) / totalCount) * 100}%`,
                    backgroundColor: '#C8102E'
                  }]} />
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Health Score Geral */}
          {totalCount > 0 && (
            <View style={styles.healthContainer}>
              <View style={styles.healthHeader}>
                <Ionicons name="pulse" size={20} color="#10B981" />
                <Text style={styles.healthTitle}>Saúde do Ecossistema</Text>
              </View>
              <View style={styles.healthBarContainer}>
                <View style={styles.healthBar}>
                  <LinearGradient
                    colors={
                      healthAverage >= 80 ? ['#10B981', '#059669'] :
                      healthAverage >= 50 ? ['#F59E0B', '#D97706'] : 
                      ['#EF4444', '#DC2626']
                    }
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={[styles.healthBarFill, { width: `${healthAverage}%` }]}
                  />
                </View>
                <Text style={styles.healthValue}>{healthAverage}%</Text>
              </View>
            </View>
          )}

          {/* Lista de Dispositivos por Tipo */}
          {filteredDevices.length > 0 ? (
            Object.keys(devicesByType).map(type => {
              const typeDevices = devicesByType[type].filter(device => {
                if (!device?.id) return false;
                if (filter === 'on' && device.status !== 'on') return false;
                if (filter === 'off' && device.status !== 'off') return false;
                if (searchQuery) {
                  const query = searchQuery.toLowerCase();
                  const matchesName = device.name?.toLowerCase().includes(query);
                  const matchesLocation = device.location?.toLowerCase().includes(query);
                  const matchesType = typeLabels[device.type]?.toLowerCase().includes(query);
                  if (!matchesName && !matchesLocation && !matchesType) return false;
                }
                return true;
              });

              if (typeDevices.length === 0) return null;

              const activeInType = typeDevices.filter(d => d.status === 'on').length;

              return (
                <View key={type} style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <View style={styles.sectionTitleContainer}>
                      <View style={styles.sectionTitleLine} />
                      <Text style={styles.sectionTitle}>
                        {typeLabels[type] || type}
                      </Text>
                    </View>
                    <View style={styles.sectionBadge}>
                      <Text style={styles.sectionCount}>
                        {activeInType}/{typeDevices.length}
                      </Text>
                    </View>
                  </View>
                  
                  {typeDevices
                    .filter(d => d && d.id)
                    .map(device => (
                      <DeviceCard
                        key={device.id}
                        device={device}
                        onToggle={handleToggleDevice}
                      />
                    ))
                  }
                </View>
              );
            })
          ) : (
            <View style={styles.emptyContainer}>
              <LinearGradient
                colors={['#1F2937', '#111827']}
                style={styles.emptyCard}
              >
                <Ionicons name="hardware-chip-outline" size={80} color="#6B7280" />
                <Text style={styles.emptyText}>
                  {searchQuery ? 'Nenhum dispositivo encontrado' : 'Nenhum dispositivo encontrado'}
                </Text>
                <Text style={styles.emptySubtext}>
                  {searchQuery 
                    ? 'Tente uma busca diferente' 
                    : 'Conecte dispositivos para começar'}
                </Text>
                {searchQuery && (
                  <TouchableOpacity 
                    style={styles.clearSearchButton}
                    onPress={() => setSearchQuery('')}
                  >
                    <Text style={styles.clearSearchText}>Limpar busca</Text>
                  </TouchableOpacity>
                )}
              </LinearGradient>
            </View>
          )}

          {/* Lista Geral (se não houver agrupamento por tipo) */}
          {filteredDevices.length > 0 && Object.keys(devicesByType).length === 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionTitleContainer}>
                  <View style={styles.sectionTitleLine} />
                  <Text style={styles.sectionTitle}>
                    Todos os Dispositivos
                  </Text>
                </View>
              </View>
              
              {filteredDevices
                .filter(d => d && d.id)
                .map(device => (
                  <DeviceCard
                    key={device.id}
                    device={device}
                    onToggle={handleToggleDevice}
                  />
                ))
              }
            </View>
          )}
        </ScrollView>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0A',
  },
  animatedContainer: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  headerGradient: {
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
    shadowColor: '#00FFFF',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
    marginBottom: 20,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 20,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerTextContainer: {
    flex: 1,
    marginLeft: 12,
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
    color: '#FFD700',
    marginBottom: 6,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#C0C0C0',
    fontWeight: '500',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1F2937',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#374151',
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#FFFFFF',
    padding: 0,
  },
  filtersContainer: {
    marginBottom: 20,
  },
  filtersScroll: {
    paddingHorizontal: 20,
    gap: 12,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1F2937',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderWidth: 2,
    borderColor: '#374151',
    gap: 8,
    minWidth: 100,
    position: 'relative',
  },
  filterButtonActive: {
    backgroundColor: '#164E63',
    borderColor: '#06B6D4',
    shadowColor: '#06B6D4',
    shadowOpacity: 0.4,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    elevation: 4,
  },
  filterText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#9CA3AF',
  },
  filterTextActive: {
    color: '#FFD700',
  },
  filterBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: '#C8102E',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  filterBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 24,
    gap: 12,
  },
  statCard: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#374151',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    elevation: 4,
  },
  statCardGradient: {
    padding: 16,
    alignItems: 'center',
    minHeight: 120,
    justifyContent: 'center',
  },
  statIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  statValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFD700',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#9CA3AF',
    fontWeight: '500',
    marginBottom: 8,
  },
  statBar: {
    width: '100%',
    height: 4,
    backgroundColor: '#374151',
    borderRadius: 2,
    overflow: 'hidden',
    marginTop: 4,
  },
  statBarFill: {
    height: '100%',
    borderRadius: 2,
  },
  healthContainer: {
    marginHorizontal: 20,
    marginBottom: 24,
    backgroundColor: '#1F2937',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#374151',
  },
  healthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  healthTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  healthBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  healthBar: {
    flex: 1,
    height: 8,
    backgroundColor: '#374151',
    borderRadius: 4,
    overflow: 'hidden',
  },
  healthBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  healthValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFD700',
    minWidth: 50,
    textAlign: 'right',
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  sectionTitleLine: {
    width: 4,
    height: 24,
    backgroundColor: '#FFD700',
    borderRadius: 2,
    marginRight: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#C8102E',
    flex: 1,
  },
  sectionBadge: {
    backgroundColor: '#1F2937',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#374151',
  },
  sectionCount: {
    fontSize: 14,
    color: '#FFD700',
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyCard: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    padding: 40,
    borderWidth: 1,
    borderColor: '#374151',
    width: '100%',
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#9CA3AF',
    marginTop: 24,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 8,
    textAlign: 'center',
  },
  clearSearchButton: {
    marginTop: 20,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: '#C8102E',
    borderRadius: 12,
  },
  clearSearchText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});

