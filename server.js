// CIRCLOSET 2.0 — Production-Structured Server Entrypoint
const { createApp } = require('./src/appServer');

const port = Number(process.env.PORT) || 3000;
const { server } = createApp();

server.listen(port, () => {
  console.log(`CIRCLOSET 2.0 running at http://localhost:${port}`);
});

const shutdown = () => {
  server.close(() => process.exit(0));
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
