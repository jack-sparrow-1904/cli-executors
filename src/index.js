const http = require('http');
const { spawn } = require('child_process');

const server = http.createServer((req, res) => {
  if (req.url === '/run' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
    });
    req.on('end', () => {
      const { prompt } = JSON.parse(body);

      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      });

      const gemini = spawn('gemini', ['-p', prompt]);

      gemini.stdout.on('data', (data) => {
        res.write(`data: ${data.toString()}\\n\\n`);
      });

      gemini.stderr.on('data', (data) => {
        console.error(`stderr: ${data}`);
        res.write(`data: [ERROR] ${data.toString()}\\n\\n`);
      });

      gemini.on('close', (code) => {
        console.log(`child process exited with code ${code}`);
        res.end();
      });

      req.on('close', () => {
        gemini.kill();
      });
    });
  } else {
    res.writeHead(404);
    res.end();
  }
});

const port = 3000;
server.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
