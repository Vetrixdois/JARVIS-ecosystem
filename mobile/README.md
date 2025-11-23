# 📱 Projeto Jarvis Mobile

Aplicativo mobile React Native desenvolvido com Expo para gerenciamento de dispositivos inteligentes.

## 📋 Pré-requisitos

### 1. Node.js
- **Versão recomendada**: Node.js 18.x ou superior
- **Download**: [nodejs.org](https://nodejs.org/)
- Verificar instalação:
```bash
node --version
npm --version
```

### 2. Expo CLI
- Instalar globalmente:
```bash
npm install -g expo-cli
```
- Ou usar npx (recomendado):
```bash
npx expo-cli --version
```

### 3. Gerenciador de Pacotes
- **npm** (vem com Node.js) ou
- **yarn** (opcional):
```bash
npm install -g yarn
```

### 4. Para Testar no Dispositivo Físico

#### Android:
- **Expo Go** app instalado no dispositivo Android
- Ou Android Studio com emulador configurado

#### iOS (apenas macOS):
- **Expo Go** app instalado no iPhone/iPad
- Ou Xcode com simulador iOS (requer macOS)

### 5. Para Testar no Emulador/Simulador

#### Android Emulator:
- **Android Studio** instalado
- SDK Android configurado
- Emulador criado e rodando

#### iOS Simulator (apenas macOS):
- **Xcode** instalado
- Command Line Tools configurados

## 🚀 Instalação

### 1. Navegar para a pasta do projeto
```bash
cd mobile
```

### 2. Instalar dependências
```bash
npm install
```
ou com yarn:
```bash
yarn install
```

### 3. Verificar instalação
```bash
npm list --depth=0
```

## ▶️ Como Rodar o Projeto

### Opção 1: Expo Go (Recomendado para desenvolvimento)
1. Instale o app **Expo Go** no seu celular:
   - [Android - Google Play](https://play.google.com/store/apps/details?id=host.exp.exponent)
   - [iOS - App Store](https://apps.apple.com/app/expo-go/id982107779)

2. Inicie o servidor:
```bash
npm start
```
ou
```bash
expo start
```

3. Escaneie o QR Code:
   - **Android**: Use o app Expo Go para escanear
   - **iOS**: Use a câmera do iPhone para escanear

### Opção 2: Android Emulator
```bash
npm run android
```
ou
```bash
expo start --android
```

### Opção 3: iOS Simulator (apenas macOS)
```bash
npm run ios
```
ou
```bash
expo start --ios
```

### Opção 4: Web Browser
```bash
npm run web
```
ou
```bash
expo start --web
```

## 🔧 Configuração Adicional

### Variáveis de Ambiente
Se o projeto usar variáveis de ambiente, crie um arquivo `.env` na pasta `mobile/`:
```env
API_URL=http://localhost:3000
SOCKET_URL=http://localhost:3000
```

### Configuração da API
Verifique o arquivo `src/services/api.js` e configure a URL base da API conforme necessário.

## 📦 Dependências Principais

- **Expo SDK 54**: Framework React Native
- **React Navigation**: Navegação entre telas
- **Axios**: Cliente HTTP
- **Socket.io-client**: Comunicação em tempo real
- **Expo Linear Gradient**: Gradientes visuais
- **React Native Reanimated**: Animações
- **AsyncStorage**: Armazenamento local

## 🐛 Solução de Problemas

### Erro: "Module not found"
```bash
# Limpar cache e reinstalar
rm -rf node_modules
npm install
npm start -- --clear
```

### Erro: "Port already in use"
```bash
# Matar processo na porta 8081
npx kill-port 8081
# Ou usar outra porta
expo start --port 8082
```

### Erro: "Metro bundler failed"
```bash
# Limpar cache do Metro
npm start -- --reset-cache
```

### Problemas com dependências nativas
```bash
# Limpar tudo e reinstalar
rm -rf node_modules
rm -rf .expo
npm install
```

## 📱 Estrutura do Projeto

```
mobile/
├── App.js                 # Componente principal
├── app.json              # Configuração Expo
├── package.json          # Dependências
├── assets/               # Imagens e recursos
├── src/
│   ├── components/      # Componentes reutilizáveis
│   ├── context/         # Context API (AuthContext)
│   ├── hooks/           # Custom hooks
│   ├── screens/         # Telas do app
│   └── services/        # Serviços (API, Socket)
└── README.md            # Este arquivo
```

## 🔐 Credenciais de Teste

Conforme o código, as credenciais de teste são:
- **Email**: leandrorocha@teste.com
- **Senha**: 90210

## 📝 Scripts Disponíveis

- `npm start` - Inicia o servidor de desenvolvimento
- `npm run android` - Inicia no Android
- `npm run ios` - Inicia no iOS (apenas macOS)
- `npm run web` - Inicia no navegador

## 🌐 Requisitos do Backend

O app mobile precisa de um backend rodando para funcionar completamente:
- API REST para autenticação e gerenciamento de dispositivos
- WebSocket server para atualizações em tempo real

Certifique-se de que o backend está rodando antes de testar todas as funcionalidades.

## 📚 Documentação Adicional

- [Expo Documentation](https://docs.expo.dev/)
- [React Navigation](https://reactnavigation.org/)
- [React Native](https://reactnative.dev/)

## ✅ Checklist de Instalação

- [ ] Node.js instalado (v18+)
- [ ] npm ou yarn instalado
- [ ] Dependências instaladas (`npm install`)
- [ ] Expo Go instalado no celular (opcional)
- [ ] Backend rodando (se necessário)
- [ ] Projeto iniciado (`npm start`)

---

**Desenvolvido com ❤️ usando React Native e Expo**


