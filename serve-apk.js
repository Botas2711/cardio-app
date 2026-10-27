const http = require('http');
const fs = require('fs');
const path = require('path');

const APK_FILE_PATH = path.resolve(__dirname, 'cardio-app.apk');
const SERVER_PORT = 8082;
const SERVER_HOST = '0.0.0.0';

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
  console.log(`Servidor de descarga APK corriendo en http://192.168.18.36:${SERVER_PORT}/`);
});
