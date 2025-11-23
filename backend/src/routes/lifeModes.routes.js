const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/authMiddleware');
const pool = require('../config/database');

// GET /api/life-modes - Listar todos os modos de vida do usuário
router.get('/', authenticateToken, async (req, res) => {
  console.log('🧭 Rota /api/life-modes carregada');
  
  try {
    const userId = req.user.id;
    
    const result = await pool.query(
      `SELECT id, name, icon, description, orchestration
       FROM life_modes 
       WHERE user_id = $1
       ORDER BY name`,
      [userId]
    );
    
    res.json(result.rows);
  } catch (error) {
    console.error('Erro ao buscar modos de vida:', error);
    res.status(500).json({ error: 'Erro ao buscar modos de vida' });
  }
});

// GET /api/life-modes/:id - Buscar modo específico
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    const result = await pool.query(
      `SELECT * FROM life_modes 
       WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Modo não encontrado' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Erro ao buscar modo:', error);
    res.status(500).json({ error: 'Erro ao buscar modo' });
  }
});

// POST /api/life-modes - Criar novo modo
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { name, icon, description, orchestration } = req.body;
    const userId = req.user.id;
    
    const result = await pool.query(
      `INSERT INTO life_modes (user_id, name, icon, description, orchestration)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [userId, name, icon, description, JSON.stringify(orchestration)]
    );
    
    const newMode = result.rows[0];
    
    const io = req.app.get('io');
    io.to(`user_${userId}`).emit('mode_created', newMode);
    
    res.status(201).json(newMode);
  } catch (error) {
    console.error('Erro ao criar modo:', error);
    res.status(500).json({ error: 'Erro ao criar modo' });
  }
});

// 🔹 Modos de vida pré-definidos
const modes = [
  {
    id: 1,
    name: 'Trabalho Focado',
    icon: '💼',
    description: 'Ambiente otimizado para produtividade',
    orchestration: {
      devices: [
        { id: 1, action: 'turn_on', config: { brightness: 100 } }, // Luz da Sala forte
        { id: 2, action: 'turn_off' }, // Luz do Quarto desligada
        { id: 3, action: 'turn_off' }, // Console desligado
        { id: 4, action: 'turn_off' }, // TV desligada
        { id: 5, action: 'turn_on', config: { recording: true } }, // Câmera ligada
      ]
    }
  },
  {
    id: 2,
    name: 'Modo Relaxar',
    icon: '🛋️',
    description: 'Ambiente aconchegante e silencioso',
    orchestration: {
      devices: [
        { id: 1, action: 'turn_on', config: { brightness: 30 } }, // Luz baixa
        { id: 2, action: 'turn_off' }, // Luz do quarto desligada
        { id: 3, action: 'turn_on' }, // Console ligado
        { id: 4, action: 'turn_off' }, // TV desligada
        { id: 5, action: 'turn_on', config: { recording: true } }, // Câmera ligada
      ]
    }
  },
  {
    id: 3,
    name: 'Boa Noite',
    icon: '🌙',
    description: 'Prepara a casa para dormir',
    orchestration: {
      devices: [
        { id: 1, action: 'turn_off' }, // Luz da Sala desligada
        { id: 2, action: 'turn_off' }, // Luz do Quarto desligada
        { id: 3, action: 'turn_off' }, // Console desligado
        { id: 4, action: 'turn_off' }, // TV desligada
        { id: 5, action: 'turn_on', config: { recording: true } }, // Câmera ligada
      ]
    }
  },
  {
    id: 4,
    name: 'Fora de Casa',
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
  }
];


// POST /api/life-modes/:id/activate - Alterna entre ativar e desativar um modo
router.post('/:id/activate', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    

    // Buscar o modo solicitado
    const result = await pool.query(
      `SELECT * FROM life_modes WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Modo não encontrado' });
    }

    const mode = result.rows[0];

    // ✅ Verificar se esse modo já está ativo
    // Vamos descobrir isso vendo se os dispositivos do modo estão "on"
    const devicesInMode = mode.orchestration?.devices || [];
    let isModeActive = false;

    if (devicesInMode.length > 0) {
      const ids = devicesInMode.map(d => d.id);
      const devicesResult = await pool.query(
        `SELECT id, status FROM devices WHERE user_id = $1 AND id = ANY($2)`,
        [userId, ids]
      );
      isModeActive = devicesResult.rows.every(d => d.status === 'on');
    }

    const io = req.app.get('io');

    if (isModeActive) {
      // 🔴 Desativar modo
      await pool.query(
        `UPDATE devices 
         SET status = 'off', config = '{}' 
         WHERE user_id = $1 AND id <> 5`,
        [userId]
      );

      await pool.query(
        `UPDATE devices 
         SET status = 'on', config = $1 
         WHERE user_id = $2 AND id = 5`,
        [JSON.stringify({ recording: true }), userId]
      );

      io.to(`user_${userId}`).emit('mode_deactivated', {
        message: `Modo "${mode.name}" desativado. Câmera da entrada permanece ligada.`,
      });

      return res.json({
        message: `Modo "${mode.name}" desativado com sucesso.`,
        active: false,
      });
    } else {
      // 🟢 Ativar modo
      const orchestration = mode.orchestration;
      if (orchestration && orchestration.devices) {
        for (const deviceAction of orchestration.devices) {
          await pool.query(
            `UPDATE devices 
             SET status = $1, config = $2 
             WHERE id = $3 AND user_id = $4`,
            [
              deviceAction.action === 'turn_on' ? 'on' : 'off',
              JSON.stringify(deviceAction.config || {}),
              deviceAction.id,
              userId,
            ]
          );
        }
      }

      io.to(`user_${userId}`).emit('mode_activated', mode);

      return res.json({
        message: `Modo "${mode.name}" ativado com sucesso.`,
        active: true,
      });
    }
  } catch (error) {
    console.error('Erro ao alternar modo:', error);
    res.status(500).json({ error: 'Erro ao alternar modo de vida' });
  }
});



// POST /api/life-modes/deactivate - Desativar todos os modos e desligar dispositivos
router.post('/deactivate', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    // 1️⃣ Desligar todos os dispositivos exceto a câmera (id: 5)
    await pool.query(
      `UPDATE devices 
       SET status = 'off', config = '{}' 
       WHERE user_id = $1 AND id <> 5`,
      [userId]
    );

    // 2️⃣ Garantir que a câmera da entrada (id: 5) fique ligada
    await pool.query(
      `UPDATE devices 
       SET status = 'on', config = $1 
       WHERE user_id = $2 AND id = 5`,
      [JSON.stringify({ recording: true }), userId]
    );

    // 3️⃣ Emitir evento via socket
    const io = req.app.get('io');
    io.to(`user_${userId}`).emit('mode_deactivated', {
      message: 'Todos os modos desativados. Câmera da entrada permanece ligada.'
    });

    res.json({
      message: 'Modos desativados com sucesso. Câmera da entrada ligada.'
    });
  } catch (error) {
    console.error('Erro ao desativar modos:', error);
    res.status(500).json({ error: 'Erro ao desativar modos' });
  }
});

module.exports = router;
