// Una prueba simple para el archivo principal
describe('Main Process', () => {
  it('debería existir', () => {
    // Verificar que el archivo principal existe
    const fs = require('fs');
    const path = require('path');
    const mainPath = path.join(__dirname, '../../main/index.js');

    expect(fs.existsSync(mainPath)).toBe(true);
  });
});
