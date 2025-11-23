import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Animated, { 
  useAnimatedStyle, 
  withSpring,
  interpolateColor 
} from 'react-native-reanimated';

const deviceIcons = {
  light: 'bulb',
  climate: 'thermometer',
  security: 'lock-closed',
  entertainment: 'musical-notes',
  appliance: 'tv',
};

export default function DeviceCard({ device, onToggle }) {
  const isOn = device.status === 'on';
  const iconName = deviceIcons[device.type] || 'bulb';
  
  const toggleStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: withSpring(isOn ? 22 : 2) }
    ],
  }));

  const bgStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      isOn ? 1 : 0,
      [0, 1],
      ['#4B5563', '#06B6D4']
    ),
  }));

  return (
    <TouchableOpacity 
      style={[styles.card, isOn && styles.cardActive]}
      onPress={() => onToggle(device)}
      activeOpacity={0.8}
    >
      <View style={styles.header}>
        <Ionicons 
          name={iconName} 
          size={32} 
          color={isOn ? '#06B6D4' : '#6B7280'} 
        />
        
        <Animated.View style={[styles.toggle, bgStyle]}>
          <Animated.View style={[styles.toggleThumb, toggleStyle]} />
        </Animated.View>
      </View>
      
      <Text style={styles.deviceName}>{device.name}</Text>
      <Text style={styles.deviceLocation}>{device.location}</Text>
      
      {device.config && (
        <View style={styles.config}>
          {device.type === 'climate' && (
            <Text style={styles.configText}>
              {device.config.temperature}°C
            </Text>
          )}
          {device.type === 'light' && (
            <Text style={styles.configText}>
              {device.config.brightness}%
            </Text>
          )}
        </View>
      )}
      
      {/* Health Score */}
      <View style={styles.healthContainer}>
        <View style={styles.healthBar}>
          <View 
            style={[
              styles.healthFill, 
              { 
                width: `${device.health_score}%`,
                backgroundColor: 
                  device.health_score >= 80 ? '#10B981' :
                  device.health_score >= 50 ? '#F59E0B' : '#EF4444'
              }
            ]} 
          />
        </View>
        <Text style={styles.healthText}>{device.health_score}%</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#1F2937',
    borderRadius: 16,
    padding: 20,
    borderWidth: 2,
    borderColor: '#374151',
    marginBottom: 12,
  },
  cardActive: {
    backgroundColor: '#164E63',
    borderColor: '#06B6D4',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  toggle: {
    width: 50,
    height: 28,
    borderRadius: 14,
    padding: 2,
  },
  toggleThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  deviceName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  deviceLocation: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  config: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#374151',
  },
  configText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '500',
  },
  healthContainer: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  healthBar: {
    flex: 1,
    height: 4,
    backgroundColor: '#374151',
    borderRadius: 2,
    overflow: 'hidden',
  },
  healthFill: {
    height: '100%',
    borderRadius: 2,
  },
  healthText: {
    fontSize: 12,
    color: '#9CA3AF',
    width: 40,
    textAlign: 'right',
  },
});