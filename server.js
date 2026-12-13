require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
app.use(express.json());
const configuredOrigins = new Set(
  (process.env.CORS_ORIGINS || '').split(',').map(origin => origin.trim()).filter(Boolean)
);
const localDevelopmentOrigin = /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/;

app.use(cors({ origin(origin, callback) {
    callback(null, Boolean(origin && (configuredOrigins.has(origin) || localDevelopmentOrigin.test(origin))));
  },
  methods: ['GET','POST','PATCH','DELETE'],
  allowedHeaders: ['Content-Type','Authorization'] }));

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api', require('./routes/auth'));
app.use('/api/deliveries', require('./routes/deliveries'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api', require('./routes/task3'));
app.use('/api', require('./routes/uploads'));

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON' });
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(process.env.PORT || 3000, () => console.log('MaziwaHub running'));
const app = require('./app');

app.listen(process.env.PORT || 3000, () => console.log('MaziwaHub running'));
