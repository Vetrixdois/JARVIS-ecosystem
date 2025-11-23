const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/authMiddleware');
const pool = require('../config/database');

// GET /api/events - Listar eventos do usuário (com paginação)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { limit = 50, offset = 0, device_id, event_type } = req.query;
    
    let query = `
      SELECT e.id, e.device_id, e.event_type, e.action, e.context, e.timestamp,
             d.name as device_name, d.type as device_type, d.location as device_location
      FROM events e
      LEFT JOIN devices d ON e.device_id = d.id
      WHERE e.user_id = $1
    `;
    
    const params = [userId];
    let paramCount = 2;
    
    // Filtros opcionais
    if (device_id) {
      query += ` AND e.device_id = $${paramCount++}`;
      params.push(device_id);
    }
    
    if (event_type) {
      query += ` AND e.event_type = $${paramCount++}`;
      params.push(event_type);
    }
    
    query += ` ORDER BY e.timestamp DESC LIMIT $${paramCount++} OFFSET $${paramCount++}`;
    params.push(limit, offset);
    
    const result = await pool.query(query, params);
    
    // Contar total de eventos
    const countResult = await pool.query(
      'SELECT COUNT(*) FROM events WHERE user_id = $1',
      [userId]
    );
    
    res.json({
      events: result.rows,
      total: parseInt(countResult.rows[0].count),
      limit: parseInt(limit),
      offset: parseInt(offset)
    });
  } catch (error) {
    console.error('Erro ao buscar eventos:', error);
    res.status(500).json({ error: 'Erro ao buscar eventos' });
  }
});

// GET /api/events/stats - Estatísticas de eventos
router.get('/stats', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { period = '7d' } = req.query;
    
    // Calcular intervalo de tempo
    let interval;
    switch (period) {
      case '24h': interval = '1 day'; break;
      case '7d': interval = '7 days'; break;
      case '30d': interval = '30 days'; break;
      default: interval = '7 days';
    }
    
    // Estatísticas gerais
    const statsResult = await pool.query(
      `SELECT 
         COUNT(*) as total_events,
         COUNT(DISTINCT device_id) as devices_used,
         COUNT(CASE WHEN event_type = 'automatic' THEN 1 END) as automatic_events,
         COUNT(CASE WHEN event_type = 'manual' THEN 1 END) as manual_events
       FROM events
       WHERE user_id = $1 
       AND timestamp >= NOW() - INTERVAL '${interval}'`,
      [userId]
    );
    
    // Dispositivos mais usados
    const topDevicesResult = await pool.query(
      `SELECT 
         d.name, d.type, d.location, 
         COUNT(*) as event_count
       FROM events e
       JOIN devices d ON e.device_id = d.id
       WHERE e.user_id = $1 
       AND e.timestamp >= NOW() - INTERVAL '${interval}'
       GROUP BY d.id, d.name, d.type, d.location
       ORDER BY event_count DESC
       LIMIT 5`,
      [userId]
    );
    
    // Eventos por hora (para gráficos)
    const hourlyResult = await pool.query(
      `SELECT 
         EXTRACT(HOUR FROM timestamp) as hour,
         COUNT(*) as count
       FROM events
       WHERE user_id = $1 
       AND timestamp >= NOW() - INTERVAL '${interval}'
       GROUP BY hour
       ORDER BY hour`,
      [userId]
    );
    
    res.json({
      period,
      stats: statsResult.rows[0],
      top_devices: topDevicesResult.rows,
      hourly_distribution: hourlyResult.rows
    });
  } catch (error) {
    console.error('Erro ao buscar estatísticas:', error);
    res.status(500).json({ error: 'Erro ao buscar estatísticas' });
  }
});

// POST /api/events - Criar novo evento (registrar ação do usuário)
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { device_id, event_type, action, context } = req.body;
    const userId = req.user.id;
    
    // Verificar se o dispositivo pertence ao usuário
    const deviceCheck = await pool.query(
      'SELECT id FROM devices WHERE id = $1 AND user_id = $2',
      [device_id, userId]
    );
    
    if (deviceCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Dispositivo não encontrado' });
    }
    
    const result = await pool.query(
      `INSERT INTO events (user_id, device_id, event_type, action, context, timestamp)
       VALUES ($1, $2, $3, $4, $5, NOW())
       RETURNING *`,
      [userId, device_id, event_type, action, JSON.stringify(context || {})]
    );
    
    const newEvent = result.rows[0];
    
    // Emitir evento via socket para learning engine
    const io = req.app.get('io');
    io.to(`user_${userId}`).emit('event_created', newEvent);
    
    res.status(201).json(newEvent);
  } catch (error) {
    console.error('Erro ao criar evento:', error);
    res.status(500).json({ error: 'Erro ao criar evento' });
  }
});

// GET /api/events/patterns - Detectar padrões de uso
router.get('/patterns', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Detectar padrões por horário e dia da semana
    const patternsResult = await pool.query(
      `SELECT 
         device_id,
         d.name as device_name,
         EXTRACT(DOW FROM timestamp) as day_of_week,
         EXTRACT(HOUR FROM timestamp) as hour,
         action,
         COUNT(*) as frequency
       FROM events e
       JOIN devices d ON e.device_id = d.id
       WHERE e.user_id = $1 
       AND e.timestamp >= NOW() - INTERVAL '30 days'
       GROUP BY device_id, d.name, day_of_week, hour, action
       HAVING COUNT(*) >= 3
       ORDER BY frequency DESC
       LIMIT 10`,
      [userId]
    );
    
    res.json({
      patterns: patternsResult.rows,
      message: 'Padrões detectados com base nos últimos 30 dias'
    });
  } catch (error) {
    console.error('Erro ao detectar padrões:', error);
    res.status(500).json({ error: 'Erro ao detectar padrões' });
  }
});

module.exports = router;