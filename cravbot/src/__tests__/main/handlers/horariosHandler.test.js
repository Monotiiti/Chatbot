// Una prueba simple para el manejador de horarios
describe('Horarios Handler', () => {
  it('debería existir', () => {
    const horariosHandler = require('../../../main/handlers/horariosHandler');
    expect(horariosHandler).toBeDefined();
    expect(horariosHandler.initHorariosHandlers).toBeDefined();
    expect(horariosHandler.getHorarios).toBeDefined();
  });
});
