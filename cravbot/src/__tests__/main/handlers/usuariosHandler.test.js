// Una prueba simple para el manejador de usuarios
describe('Usuarios Handler', () => {
  it('debería existir', () => {
    const usuariosHandler = require('../../../main/handlers/usuariosHandler');
    expect(usuariosHandler).toBeDefined();
    expect(usuariosHandler.initUsuariosHandlers).toBeDefined();
  });
});
