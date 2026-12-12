require('dotenv').config();
const express = require('express');
// const cors = require('cors');   // Task 3 uncomments this during the CORS step

const app = express();
app.use(express.json());
// app.use(cors({ origin: 'http://localhost:5500',
//   methods: ['GET','POST','PATCH','DELETE'],
//   allowedHeaders: ['Content-Type','Authorization'] }));

app.get('/health', (req, res) => res.json({ status: 'ok' }));

const certificates = require('./routes/certificates');   // Task 5

app.use('/api', require('./routes/auth'));
app.use('/api/deliveries', require('./routes/deliveries'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api', require('./routes/task3'));
app.use('/api', require('./routes/uploads'));
app.use('/api/certificates', certificates.router);       // Task 5

app.use(certificates.errorHandler);    
app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.get('/', (req, res) => {
  res.json({
    name: 'MaziwaHub API',
    status: 'running',
    health: '/health'
  });
});                  // Task 5: keep BEFORE the generic handler below

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON' });
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});


module.exports = app;