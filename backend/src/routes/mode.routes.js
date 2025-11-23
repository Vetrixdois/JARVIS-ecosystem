const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/authMiddleware');
const pool = require('../config/database');

// ============================================================
// 🔹 GET /api/life-modes - Listar modos do usuário
// ============================================================
router.get('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      `SELECT * FROM life_modes 
       WHERE user_id = $1
       ORDER BY name`,
      [userId]
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Erro ao buscar modos:', error);
    res.status(500).json({ error: 'Erro ao buscar modos' });
  }
});

// ============================================================
// 🔹 POST /api/life-modes/:id/activate - Ativar modo
// ============================================================
router.post('/:id/activate', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Buscar o modo
    const modeResult = await pool.query(
      'SELECT * FROM life_modes WHERE id = $1 AND user_id = $2',
      [id, userId]
    );

    if (modeResult.rows.length === 0) {
      return res.status(404).json({ error: 'Modo não encontrado' });
    }

    const mode = modeResult.rows[0];
    console.log('📦 Tipo de orchestration:', typeof mode.orchestration);
    console.log('📦 Valor de orchestration:', mode.orchestration);

    const orchestration = typeof mode.orchestration === 'string'
  ? JSON.parse(mode.orchestration)
  : mode.orchestration;

  console.log('🎯 Ativando modo:', mode.name);
  console.log('📋 Orquestração:', orchestration);


    // Executar cada ação nos dispositivos
    if (orchestration && orchestration.devices) {
      for (const deviceAction of orchestration.devices) {
        const { id: deviceId, action, config } = deviceAction;

        // Determinar o status baseado na ação
        const status = action === 'turn_on' ? 'on' : 'off';

        console.log(`  🔧 Device ${deviceId}: ${action} (status: ${status})`);

        // Atualizar o dispositivo
        await pool.query(
          `UPDATE devices 
           SET status = $1, config = $2, updated_at = NOW()
           WHERE id = $3 AND user_id = $4`,
          [
            status, 
            config ? JSON.stringify(config) : null, 
            deviceId, 
            userId
          ]
        );
      }
    }

    // Buscar todos os dispositivos atualizados
    const devicesResult = await pool.query(
      'SELECT * FROM devices WHERE user_id = $1',
      [userId]
    );

    // Marcar modo como ativo
    await pool.query(
      `UPDATE life_modes SET is_active = false WHERE user_id = $1`,
      [userId]
    );
    await pool.query(
      `UPDATE life_modes SET is_active = true WHERE id = $1`,
      [id]
    );

    // Emitir evento via socket
    const io = req.app.get('io');
    if (io) {
      io.to(`user_${userId}`).emit('mode_activated', {
        mode: mode,
        devices: devicesResult.rows
      });
    }

    res.json({
      success: true,
      mode: mode,
      devices: devicesResult.rows
    });
  } catch (error) {
    console.error('❌ Erro ao ativar modo:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================
// 🔹 POST /api/life-modes/:id/deactivate - Desativar modo
// ============================================================
router.post('/:id/deactivate', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Buscar o modo
    const modeResult = await pool.query(
      'SELECT * FROM life_modes WHERE id = $1 AND user_id = $2',
      [id, userId]
    );

    if (modeResult.rows.length === 0) {
      return res.status(404).json({ error: 'Modo não encontrado' });
    }

    const mode = modeResult.rows[0];
    const orchestration = mode.orchestration;

    console.log('🔴 Desativando modo:', mode.name);

    // Desligar todos os dispositivos EXCETO a câmera (id: 5)
    if (orchestration && orchestration.devices) {
      for (const deviceAction of orchestration.devices) {
        const { id: deviceId } = deviceAction;

        // Pular a câmera (id 5)
        if (deviceId === 5) {
          console.log(`  📷 Câmera mantida ligada`);
          continue;
        }

        console.log(`  🔌 Device ${deviceId}: desligando`);

        await pool.query(
          `UPDATE devices 
           SET status = 'off', updated_at = NOW()
           WHERE id = $1 AND user_id = $2`,
          [deviceId, userId]
        );
      }
    }

    // Desmarcar modo como ativo
    await pool.query(
      `UPDATE life_modes SET is_active = false WHERE id = $1`,
      [id]
    );

    // Buscar todos os dispositivos atualizados
    const devicesResult = await pool.query(
      'SELECT * FROM devices WHERE user_id = $1',
      [userId]
    );

    // Emitir evento via socket
    const io = req.app.get('io');
    if (io) {
      io.to(`user_${userId}`).emit('mode_deactivated', {
        mode: mode,
        devices: devicesResult.rows
      });
    }

    res.json({
      success: true,
      devices: devicesResult.rows
    });
  } catch (error) {
    console.error('❌ Erro ao desativar modo:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;