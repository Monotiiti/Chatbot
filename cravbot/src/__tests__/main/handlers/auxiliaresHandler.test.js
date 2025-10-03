// Una prueba simple para el manejador de auxiliares
describe('Auxiliares Handler', () => {
  it('debería existir', () => {
    const auxiliaresHandler = require('../../../main/handlers/auxiliaresHandler');
    expect(auxiliaresHandler).toBeDefined();
    expect(auxiliaresHandler.initAuxiliaresHandlers).toBeDefined();
    expect(auxiliaresHandler.getEntidades).toBeDefined();
  });
});
