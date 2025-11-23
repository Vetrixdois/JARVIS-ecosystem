import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const modeIcons = {
  '💼': 'briefcase',      // Trabalho Focado
  '🛋️': 'bed',           // Modo Relaxar
  '🌙': 'moon',           // Boa Noite
  '🚪': 'exit',           // Fora de Casa
};

export default function ModeCard({ mode, isActive, onPress }) {
  const iconName = modeIcons[mode.icon] || 'home'; // fallback para 'home'
  
  return (
    <TouchableOpacity
      style={[styles.card, isActive && styles.cardActive]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Ionicons
        name={iconName}
        size={36}
        color={isActive ? '#06B6D4' : '#9CA3AF'}
      />
      
      <Text style={[styles.modeName, isActive && styles.modeNameActive]}>
        {mode.name}
      </Text>
      
      {isActive && (
        <Text style={styles.activeText}>Ativo</Text>
      )}
      
      {!isActive && mode.usage_count > 0 && (
        <Text style={styles.usageText}>
          Usado {mode.usage_count}x
        </Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '48%',
    backgroundColor: '#1F2937',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#374151',
    marginBottom: 12,
  },
  cardActive: {
    backgroundColor: '#164E63',
    borderColor: '#06B6D4',
  },
  modeName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginTop: 12,
    textAlign: 'center',
  },
  modeNameActive: {
    color: '#06B6D4',
  },
  activeText: {
    fontSize: 12,
    color: '#06B6D4',
    marginTop: 4,
  },
  usageText: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 4,
  },
});