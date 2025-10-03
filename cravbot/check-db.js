const { query } = require('./src/main/db/mysql');

async function checkDatabase() {
  try {
    console.log('Checking database structure...');
    
    // Check tables
    const tables = await query('SHOW TABLES');
    console.log('\n--- TABLES ---');
    tables.forEach(t => console.log(Object.values(t)[0]));
    
    // Check cita table structure
    console.log('\n--- CITA TABLE STRUCTURE ---');
    const citaStructure = await query('DESCRIBE cita');
    citaStructure.forEach(col => {
      console.log(`${col.Field} (${col.Type}) ${col.Null === 'YES' ? 'NULL' : 'NOT NULL'} ${col.Key} ${col.Default ? `DEFAULT ${col.Default}` : ''}`);
    });
    
    // Check estado_cita table
    console.log('\n--- ESTADO_CITA TABLE ---');
    const estados = await query('SELECT * FROM estado_cita');
    estados.forEach(estado => {
      console.log(`ID: ${estado.id}, Nombre: ${estado.nombre}`);
    });
    
    // Check for reagendamientos
    console.log('\n--- SAMPLE REAGENDAMIENTOS ---');
    const reagendamientos = await query(`
      SELECT c.id, c.fecha, c.fecha_original, c.motivo_reagendamiento, c.estado_id, 
             ec.nombre AS estado_nombre, c.horario_id, c.horario_original_id
      FROM cita c
      LEFT JOIN estado_cita ec ON c.estado_id = ec.id
      WHERE c.fecha_original IS NOT NULL OR c.motivo_reagendamiento IS NOT NULL
      LIMIT 5
    `);
    
    if (reagendamientos.length > 0) {
      reagendamientos.forEach(r => console.log(JSON.stringify(r)));
    } else {
      console.log('No reagendamientos found with fecha_original or motivo_reagendamiento');
      
      // Try to find any reagendamientos by estado
      console.log('\n--- SEARCHING BY ESTADO ---');
      const byEstado = await query(`
        SELECT c.id, c.fecha, c.fecha_original, c.motivo_reagendamiento, c.estado_id, 
               ec.nombre AS estado_nombre, c.horario_id, c.horario_original_id
        FROM cita c
        LEFT JOIN estado_cita ec ON c.estado_id = ec.id
        WHERE c.estado_id = 2 OR c.estado_id = 4 OR ec.nombre = 'Reagendada'
        LIMIT 5
      `);
      
      if (byEstado.length > 0) {
        byEstado.forEach(r => console.log(JSON.stringify(r)));
      } else {
        console.log('No reagendamientos found by estado');
      }
    }
    
    // Check for any citas
    console.log('\n--- SAMPLE CITAS ---');
    const citas = await query('SELECT * FROM cita LIMIT 5');
    citas.forEach(c => console.log(JSON.stringify(c)));
    
  } catch (err) {
    console.error('Error:', err);
  } finally {
    process.exit(0);
  }
}

checkDatabase();
