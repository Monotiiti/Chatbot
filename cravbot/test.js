console.log('Testing application structure...');

// Check if required files exist
const fs = require('fs');
const path = require('path');

const requiredFiles = [
  'src/main/index.js',
  'src/main/preload.js',
  'src/backend/server.js',
  'src/backend/database.js',
  'src/renderer/index.html',
  'src/renderer/index.js',
  'src/renderer/styles.css',
  'src/renderer/components/App.js',
  'src/renderer/components/Header.js',
  'src/renderer/components/NavigationBar.js',
  'src/renderer/components/DaySelector.js',
  'src/renderer/components/AppointmentsTable.js',
  'src/renderer/components/ExportButton.js',
  'webpack.config.js',
  '.babelrc'
];

let allFilesExist = true;

for (const file of requiredFiles) {
  const filePath = path.join(__dirname, file);
  if (!fs.existsSync(filePath)) {
    console.error(`Missing file: ${file}`);
    allFilesExist = false;
  } else {
    console.log(`File exists: ${file}`);
  }
}

if (allFilesExist) {
  console.log('All required files exist!');
} else {
  console.error('Some required files are missing!');
}

// Check package.json
const packageJson = require('./package.json');
console.log('Package name:', packageJson.name);
console.log('Main file:', packageJson.main);
console.log('Dependencies:', Object.keys(packageJson.dependencies).length);
console.log('DevDependencies:', Object.keys(packageJson.devDependencies).length);
