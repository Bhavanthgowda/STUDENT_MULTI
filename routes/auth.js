const express = require('express');
const bcrypt = require('bcryptjs');
const { readStudents, publicStudent } = require('../utils/store');
const router = express.Router();
router.post('/login', async (req, res) => {
  const { role, username, password } = req.body || {};
  if (!['admin', 'student'].includes(role) || typeof username !== 'string' || typeof password !== 'string' || !username.trim() || !password) {
    return res.status(400).json({ success: false, message: 'Select a role and enter username and password' });
  }
  if (role === 'admin') {
    const adminUser = process.env.ADMIN_USERNAME || 'admin';
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123';
    if (username.trim() !== adminUser || password !== adminPassword) return res.status(401).json({ success: false, message: 'Invalid admin credentials' });
    req.session.user = { role: 'admin', username: adminUser };
    return res.json({ success: true, user: req.session.user });
  }
  const student = readStudents().find(s => s.usn.toUpperCase() === username.trim().toUpperCase());
  if (!student || !await bcrypt.compare(password, student.passwordHash)) return res.status(401).json({ success: false, message: 'Invalid student credentials' });
  req.session.user = { role: 'student', studentId: student.id, username: student.usn };
  res.json({ success: true, user: req.session.user, student: publicStudent(student) });
});
router.get('/me', (req, res) => {
  if (!req.session.user) return res.status(401).json({ success: false, message: 'Not logged in' });
  res.json({ success: true, user: req.session.user });
});
router.post('/logout', (req, res) => req.session.destroy(() => res.json({ success: true, message: 'Logged out' })));
module.exports = router;
