const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

async function migrate() {
  const migrationsDir = path.join(__dirname, '../migrations');
  const files = fs.readdirSync(migrationsDir).sort();

  console.log('🚀 Iniciando migrations...\n');

  for (const file of files) {
    if (file.endsWith('.sql')) {
      console.log(`⚙️  Executando: ${file}`);
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      
      try {
        await pool.query(sql);
        console.log(`✅ ${file} - Sucesso\n`);
      } catch (error) {
        console.error(`❌ ${file} - Erro:`, error.message);
        process.exit(1);
      }
    }
  }

  console.log('✅ Todas migrations executadas com sucesso!');
  process.exit(0);
}

migrate();