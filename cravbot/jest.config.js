module.exports = {
  // La raíz del proyecto donde Jest buscará los archivos
  rootDir: '.',
  
  // Los directorios donde Jest buscará los módulos
  moduleDirectories: ['node_modules', 'src'],
  
  // Patrones para ignorar ciertos archivos
  testPathIgnorePatterns: ['/node_modules/', '/dist/'],
  
  // Extensiones de archivo que Jest debe considerar
  moduleFileExtensions: ['js', 'json', 'jsx', 'ts', 'tsx', 'node'],
  
  // Patrón para encontrar archivos de prueba
  testMatch: ['**/__tests__/**/*.js', '**/?(*.)+(spec|test).js'],
  
  // Configuración de cobertura
  collectCoverageFrom: [
    'src/**/*.{js,jsx}',
    '!src/**/*.d.ts',
    '!**/node_modules/**',
    '!**/dist/**'
  ],
  
  // Directorio donde se guardarán los informes de cobertura
  coverageDirectory: 'coverage',
  
  // Umbral de cobertura
  coverageThreshold: {
    global: {
      branches: 70,
      functions: 70,
      lines: 70,
      statements: 70
    }
  },
  
  // Configuración del entorno
  testEnvironment: 'node',
  
  // Configuración de mocks
  setupFiles: ['./jest.setup.js'],
  
  // Transformaciones
  transform: {},
  
  // Configuración de informes
  verbose: true
};
