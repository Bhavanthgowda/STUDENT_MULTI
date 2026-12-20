require('dotenv').config();
const express = require('express');
const session = require('express-session');
const helmet = require('helmet');
const path = require('path');
const authRoutes = require('./routes/auth');
const studentRoutes = require('./routes/students');
const analyticsRoutes = require('./routes/analytics');
const { ensureDataFile } = require('./utils/store');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const environment = process.env.NODE_ENV || 'development';
ensureDataFile();
app.disable('x-powered-by');
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));
app.use(session({
  name: 'student.sid',
  secret: process.env.SESSION_SECRET || 'local-demo-secret-change-before-production',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: false, maxAge: 1000 * 60 * 60 * 4 }
}));

app.get('/health', (req, res) => res.json({ status: 'UP', environment, application: 'Student Management System' }));
app.get('/api/environment', (req, res) => res.json({ application: 'Student Management System', environment }));
app.use('/api/auth', authRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use(express.static(path.join(__dirname, 'public')));
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.use((req, res) => res.status(404).json({ success: false, message: 'Endpoint not found' }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ success: false, message: 'Internal server error' });
});

if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => console.log(`Student Management System running on ${PORT} (${environment})`));
}
module.exports = app;
