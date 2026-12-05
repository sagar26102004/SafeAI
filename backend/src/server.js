const { createApp } = require('./app');

const port = Number(process.env.PORT) || 3001;
const app = createApp();

app.listen(port, '127.0.0.1', () => {
  process.stdout.write(`Service usage API listening on http://localhost:${port}\n`);
});
