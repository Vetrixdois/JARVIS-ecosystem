const express = require('express');
const cors = require('cors');
const http = require('http');
const socketIO = require('socket.io');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = socketIO(server, {
  cors: {
    origin: ['http://localhost:5173', 'http://localhost:19006'],
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Socket.io - Sincronização em tempo real
io.on('connection', (socket) => {
  console.log('✅ Cliente conectado:', socket.id);
  
  socket.on('authenticate', (userId) => {
    socket.join(`user_${userId}`);
    console.log(`👤 Usuário ${userId} autenticado no socket`);
  });
  
  socket.on('disconnect', () => {
    console.log('❌ Cliente desconectado:', socket.id);
  });
});

app.set('io', io);

// Routes básicas
app.use('/api/auth', require('./src/routes/auth.routes'));
app.use('/api/devices', require('./src/routes/devices.routes'));
app.use('/api/life-modes', require('./src/routes/lifeModes.routes'));
app.use('/api/events', require('./src/routes/events.routes'));
app.use('/api/life-modes', require('./src/routes/mode.routes')); 
app.get('/', (req, res) => {
  res.json({ 
    message: 'JARVIS Ecosystem API',
    version: '1.0.0',
    status: 'online'
  });
});

app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date(),
    database: 'connected',
    message: 'JARVIS Ecosystem funcionando! 🚀'
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('❌ Erro:', err.stack);
  res.status(500).json({ 
    error: 'Algo deu errado!',
    message: err.message 
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log('\n╔═══════════════════════════════════════════╗');
  console.log('║   🤖 JARVIS ECOSYSTEM - Backend API      ║');
  console.log('╚═══════════════════════════════════════════╝\n');
  console.log(`🚀 Servidor rodando na porta ${PORT}`);
  console.log(`🌐 Health check: http://localhost:${PORT}/api/health`);
  console.log(`📡 WebSocket ativo para sincronização\n`);
  console.log('Pressione Ctrl+C para parar\n');
});