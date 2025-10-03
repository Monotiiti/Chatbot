// Una prueba simple para el módulo mysql.js
describe('MySQL Database Module', () => {
  it('debería existir', () => {
    const mysql = require('../../../main/db/mysql');
    expect(mysql).toBeDefined();
    expect(mysql.query).toBeDefined();
    expect(mysql.testConnection).toBeDefined();
    expect(mysql.closePool).toBeDefined();
  });
});
