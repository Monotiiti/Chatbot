// Una prueba simple para el manejador de exportación
describe('Export Handler', () => {
  it('debería existir', () => {
    const exportHandler = require('../../../main/handlers/exportHandler');
    expect(exportHandler).toBeDefined();
    expect(exportHandler.initExportHandlers).toBeDefined();
    expect(exportHandler.exportData).toBeDefined();
  });
});
