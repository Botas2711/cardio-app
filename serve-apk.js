const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const APK_FILE_PATH = path.resolve(__dirname, 'cardio-app.apk');
const SERVER_PORT = 8082;
const SERVER_HOST = '0.0.0.0';

const getLocalIp = () => {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal && !iface.address.startsWith('169.254')) {
        return iface.address;
      }
    }
  }
  return 'localhost';
};

const downloadServer = http.createServer((request, response) => {
  if (request.url === '/' || request.url === '/cardio-app.apk' || request.url === '/download') {
    if (!fs.existsSync(APK_FILE_PATH)) {
      response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end('Archivo APK no encontrado en el servidor.');
      return;
    }

    const fileStats = fs.statSync(APK_FILE_PATH);
    response.writeHead(200, {
      'Content-Type': 'application/vnd.android.package-archive',
      'Content-Length': fileStats.size,
      'Content-Disposition': 'attachment; filename="cardio-app.apk"',
      'Access-Control-Allow-Origin': '*'
    });

    const fileStream = fs.createReadStream(APK_FILE_PATH);
    fileStream.pipe(response);
    console.log(`[Descarga] APK descargado exitosamente por: ${request.socket.remoteAddress}`);
  } else {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Ruta no encontrada');
  }
});

downloadServer.listen(SERVER_PORT, SERVER_HOST, () => {
  const ip = getLocalIp();
  console.log(`Servidor de descarga APK corriendo en http://${ip}:${SERVER_PORT}/cardio-app.apk`);
});
