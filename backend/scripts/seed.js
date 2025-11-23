const path = require('path');
require('dotenv').config({path: path.join(__dirname, '../.env'), override: true });

const { Pool } = require('pg');
const bcrypt = require('bcrypt');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

async function seed() {
  console.log('🌱 Iniciando seed...\n');

  try {
    // Criar usuário de teste
    const hashedPassword = await bcrypt.hash('90210', 10);
    const userResult = await pool.query(
      'INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING id',
      ['Leandro Rocha', 'leandrorocha@teste.com', hashedPassword]
    );
    const userId = userResult.rows[0].id;
    console.log('✅ Usuário criado:', userId);

    // Criar dispositivos de exemplo
    const devices = [
      { name: 'Luz da Sala', type: 'light', location: 'Sala', config: { brightness: 80 } },
      { name: 'Luz do Quarto', type: 'light', location: 'Quarto', config: { brightness: 60 } },
      { name: 'Console', type: 'entertainment', location: 'Quarto', config: { status: "desligado" } },
      { name: 'TV Quarto', type: 'entertainment', location: 'Quarto', config: {status: "desligado"} },
      { name: 'Câmera da Entrada', type: 'security', location: 'Entrada', config: { recording: true} },
    ];

    for (const device of devices) {
      await pool.query(
        `INSERT INTO devices (user_id, name, type, location, config, status, health_score)
         VALUES ($1, $2, $3, $4, $5, 'off', 100)`,
        [userId, device.name, device.type, device.location, JSON.stringify(device.config)]
      );
    }
    console.log('✅ Dispositivos criados:', devices.length);

    // Criar modos de vida
    const modes = [
      {
        name: 'Trabalho Focado',
        icon: '💼',
        description: 'Ambiente otimizado para produtividade',
        orchestration: {
          devices: [
            { id: 1, action: 'turn_on', config: { brightness: 100 } }, // Luz da Sala forte
            { id: 2, action: 'turn_off' }, // Luz do Quarto desligada
            { id: 3, action: 'turn_off' }, // Console desligado
            { id: 4, action: 'turn_off' }, // TV desligada
            { id: 5, action: 'turn_on', config: { recording: true } },
          ]
        }
      },
      {
        name: 'Modo Relaxar',
        icon: '🛋️',
        description: 'Ambiente aconchegante e silencioso',
        orchestration: {
        devices: [
      { id: 1, action: 'turn_on', config: { brightness: 30 } },
      { id: 2, action: 'turn_off' }, // Luz do Quarto desligada
      { id: 3, action: 'turn_on' }, // Console ligado pra entretenimento
      { id: 4, action: 'turn_off' },
      { id: 5, action: 'turn_on', config: { recording: true } }, // Câmera ligada
          ]
        }
      },
      {
        name: 'Boa Noite',
        icon: '🌙',
        description: 'Prepara a casa para dormir',
        orchestration: {
          devices: [
            { id: 1, action: 'turn_off' }, // Luz da Sala desligada
            { id: 2, action: 'turn_off'}, // Luz do Quarto desligada
            { id: 3, action: 'turn_off' }, // Console desligado
            { id: 4, action: 'turn_off' }, // TV desligada
            { id: 5, action: 'turn_on', config: { recording: true } }, // Câmera ligada
          ]
        }
      },
      { name: 'Fora de Casa',
  icon: '🚪',
  description: 'Economia de energia e segurança ativada',
  orchestration: {
    devices: [
      { id: 1, action: 'turn_off' },
      { id: 2, action: 'turn_off' },
      { id: 3, action: 'turn_off' },
      { id: 4, action: 'turn_off' },
      { id: 5, action: 'turn_on', config: { recording: true } }, // Câmera ligada
    ]
  }
},
    ];

    for (const mode of modes) {
      await pool.query(
        `INSERT INTO life_modes (user_id, name, icon, description, orchestration)
         VALUES ($1, $2, $3, $4, $5)`,
        [userId, mode.name, mode.icon, mode.description, JSON.stringify(mode.orchestration)]
      );
    }
    console.log('✅ Modos de vida criados:', modes.length);

    // Criar eventos de exemplo (para o learning engine)
    const now = new Date();
    const events = [];
    
   // ========== ROTINA DE MANHÃ ==========
// Segunda a Sexta, 6h - Acorda (Luz do Quarto)
for (let day = 0; day < 5; day++) {
  for (let week = 0; week < 4; week++) { // 4 semanas de histórico
    events.push({
      device_id: 2, // Luz do Quarto
      action: 'turn_on',
      context: { hour: 6, day_of_week: 1 + day } // 1=Segunda, 5=Sexta
    });
  }
}

// ========== ROTINA DE FIM DE SEMANA ==========
// Sábado e Domingo, 20h - Gaming (Console + TV)
for (let week = 0; week < 4; week++) {
  // Sábado
  events.push({
    device_id: 3, // Console
    action: 'turn_on',
    context: { hour: 20, day_of_week: 6 }
  });
  events.push({
    device_id: 4, // TV Quarto
    action: 'turn_on',
    context: { hour: 20, day_of_week: 6 }
  });
  
  // Domingo
  events.push({
    device_id: 3, // Console
    action: 'turn_on',
    context: { hour: 20, day_of_week: 0 }
  });
  events.push({
    device_id: 4, // TV Quarto
    action: 'turn_on',
    context: { hour: 20, day_of_week: 0 }
  });
}

// ========== ROTINA NOTURNA ==========
// Todo dia, 23h - Boa Noite (desliga tudo)
for (let day = 0; day < 7; day++) { // Todos os dias da semana
  for (let week = 0; week < 4; week++) { // 4 semanas
    // Desliga Luz da Sala
    events.push({
      device_id: 1,
      action: 'turn_off',
      context: { hour: 23, day_of_week: day }
    });
    
    // Desliga Luz do Quarto
    events.push({
      device_id: 2,
      action: 'turn_off',
      context: { hour: 23, day_of_week: day }
    });
    
    // Desliga Console
    events.push({
      device_id: 3,
      action: 'turn_off',
      context: { hour: 23, day_of_week: day }
    });
    
    // Desliga TV
    events.push({
      device_id: 4,
      action: 'turn_off',
      context: { hour: 23, day_of_week: day }
    });
    
    // Câmera continua ligada (segurança)
    events.push({
      device_id: 5,
      action: 'turn_on',
      context: { hour: 23, day_of_week: day }
    });
  }
}

// ========== INSERIR NO BANCO ==========
for (const event of events) {
  await pool.query(
    `INSERT INTO events (user_id, device_id, event_type, action, context, created_at)
     VALUES ($1, $2, 'manual', $3, $4, NOW() - INTERVAL '${Math.random() * 30} days')`,
    [userId, event.device_id, event.action, JSON.stringify(event.context)]
  );
}

console.log('✅ Eventos criados:', events.length);

    console.log('\n✅ Seed concluído com sucesso!');
    console.log('\n📝 Credenciais de teste:');
    console.log('Email: leandrorocha@teste.com');
    console.log('Senha: 90210');

  } catch (error) {
    console.error('❌ Erro no seed:', error);
  } finally {
    process.exit(0);
  }
}

seed();
