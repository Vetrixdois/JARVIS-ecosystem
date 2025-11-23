const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/authMiddleware');
const pool = require('../config/database'); // Ajuste o caminho se necessário

// ============================================================
// 🔹 GET /api/devices - Listar dispositivos do usuário
// ============================================================
router.get('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      `SELECT id, name, type, location, status, config, health_score
       FROM devices 
       WHERE user_id = $1
       ORDER BY location, name`,
      [userId]
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Erro ao buscar dispositivos:', error);
    res.status(500).json({ error: 'Erro ao buscar dispositivos' });
  }
});

// ============================================================
// 🔹 GET /api/devices/:id - Buscar dispositivo específico
// ============================================================
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const result = await pool.query(
      `SELECT * FROM devices 
       WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Dispositivo não encontrado' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Erro ao buscar dispositivo:', error);
    res.status(500).json({ error: 'Erro ao buscar dispositivo' });
  }
});

// ============================================================
// 🔹 POST /api/devices - Criar novo dispositivo
// ============================================================
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { name, type, location, config } = req.body;
    const userId = req.user.id;

    const result = await pool.query(
      `INSERT INTO devices (user_id, name, type, location, config, status, health_score)
       VALUES ($1, $2, $3, $4, $5, 'off', 100)
       RETURNING *`,
      [userId, name, type, location, JSON.stringify(config || {})]
    );

    const newDevice = result.rows[0];

    // Emitir evento via socket
    const io = req.app.get('io');
    io.to(`user_${userId}`).emit('device_updated', newDevice);

    res.status(201).json(newDevice);
  } catch (error) {
    console.error('Erro ao criar dispositivo:', error);
    res.status(500).json({ error: 'Erro ao criar dispositivo' });
  }
});

// ============================================================
// 🔹 PUT /api/devices/:id - Atualizar dispositivo
// ============================================================
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, type, location, status, config } = req.body;
    const userId = req.user.id;

    // Verifica se o dispositivo pertence ao usuário
    const checkResult = await pool.query(
      'SELECT * FROM devices WHERE id = $1 AND user_id = $2',
      [id, userId]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({ error: 'Dispositivo não encontrado' });
    }

    const existing = checkResult.rows[0];

    // Atualiza apenas os campos enviados
    const newName = name ?? existing.name;
    const newType = type ?? existing.type;
    const newLocation = location ?? existing.location;
    const newStatus = status ?? existing.status;
    const newConfig = config ? JSON.stringify(config) : existing.config;

    const result = await pool.query(
      `UPDATE devices
       SET name = $1, type = $2, location = $3, status = $4, config = $5, updated_at = NOW()
       WHERE id = $6 AND user_id = $7
       RETURNING *`,
      [newName, newType, newLocation, newStatus, newConfig, id, userId]
    );

    const updatedDevice = result.rows[0];

    // Emitir evento via socket
    const io = req.app.get('io');
    io.to(`user_${userId}`).emit('device_updated', updatedDevice);

    res.json(updatedDevice);
  } catch (error) {
    console.error('Erro ao atualizar dispositivo:', error);
    res.status(500).json({ error: error.message || 'Erro ao atualizar dispositivo' });
  }
});

// ============================================================
// 🔹 DELETE /api/devices/:id - Deletar dispositivo
// ============================================================
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const result = await pool.query(
      `DELETE FROM devices 
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Dispositivo não encontrado' });
    }

    // Emitir evento via socket
    const io = req.app.get('io');
    io.to(`user_${userId}`).emit('device_deleted', { id: parseInt(id) });

    res.json({ message: 'Dispositivo deletado com sucesso' });
  } catch (error) {
    console.error('Erro ao deletar dispositivo:', error);
    res.status(500).json({ error: 'Erro ao deletar dispositivo' });
  }
});

module.exports = router;
