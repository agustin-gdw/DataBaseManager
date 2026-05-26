// Script de debugging para producción
const { app } = require('electron');
const path = require('path');
const fs = require('fs');

console.log('=== DEBUG INFO ===');
console.log('App path:', app.getAppPath());
console.log('Is packaged:', app.isPackaged);
console.log('__dirname:', __dirname);
console.log('process.resourcesPath:', process.resourcesPath);

// Verificar rutas
const possiblePaths = [
  path.join(__dirname, '../build/index.html'),
  path.join(__dirname, 'build/index.html'),
  path.join(process.resourcesPath, 'build/index.html'),
  path.join(app.getAppPath(), 'build/index.html'),
];

console.log('\n=== CHECKING PATHS ===');
possiblePaths.forEach(p => {
  const exists = fs.existsSync(p);
  console.log(`${exists ? '✓' : '✗'} ${p}`);
});

// Listar archivos en __dirname
console.log('\n=== FILES IN __dirname ===');
try {
  const files = fs.readdirSync(__dirname);
  console.log(files);
} catch (e) {
  console.error('Error reading __dirname:', e);
}

// Listar archivos en parent directory
console.log('\n=== FILES IN PARENT ===');
try {
  const files = fs.readdirSync(path.join(__dirname, '..'));
  console.log(files);
} catch (e) {
  console.error('Error reading parent:', e);
}
