import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { Image } from 'react-native';
import logoJarvis from '../../assets/jarvis-logo.png';


export default function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    if (!email || !password) {
      Alert.alert('Erro', 'Preencha todos os campos');
      return;
    }

    setLoading(true);
    const result = await login(email, password);
    setLoading(false);

    if (!result.success) {
      Alert.alert('Erro', result.error);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
       <Image source={logoJarvis} style={styles.logo} resizeMode="contain" />
        <Text style={styles.subtitle}>Ecossistema de Vida Inteligente</Text>

        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor="#6B7280"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />

        <TextInput
          style={styles.input}
          placeholder="Senha"
          placeholderTextColor="#6B7280"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <TouchableOpacity
          style={styles.button}
          onPress={handleLogin}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.buttonText}>Entrar</Text>
          )}
        </TouchableOpacity>

        <Text style={styles.hint}>
          Use: leandrorocha@teste.com / 90210
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1A0000", // fundo escuro avermelhado
  },
  content: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  logo: {
  width: 180,
  height: 180,
  alignSelf: 'center',
  marginBottom: 20,
  shadowColor: '#00FFFF', // azul ciano tipo holograma
  shadowOffset: { width: 0, height: 0 },
  shadowOpacity: 0.8,
  shadowRadius: 12,
  elevation: 10, // ativa no Android
},

  title: {
    fontSize: 48,
    fontWeight: "bold",
    color: "#FFD700", // amarelo ouro
    textAlign: "center",
    marginBottom: 8,
    textShadowColor: "#FF4500",
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#FF6347", // vermelho tomate
    textAlign: "center",
    marginBottom: 48,
  },
  input: {
    backgroundColor: "#2D0000",
    borderWidth: 1,
    borderColor: "#660000",
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: "#FFF",
    marginBottom: 16,
  },
  inputError: {
    borderColor: "#FF3B3B",
  },
  errorText: {
    color: "#FF3B3B",
    fontSize: 14,
    textAlign: "center",
    marginBottom: 8,
  },
  button: {
    backgroundColor: "#FFD700", // amarelo ouro
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginTop: 8,
    shadowColor: "#FF4500",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.6,
    shadowRadius: 8,
  },
  buttonText: {
    color: "#1A0000",
    fontSize: 16,
    fontWeight: "700",
  },
  hint: {
    color: "#B22222",
    fontSize: 12,
    textAlign: "center",
    marginTop: 16,
  },
});