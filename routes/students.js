const express = require('express');
const bcrypt = require('bcryptjs');
const { randomUUID } = require('crypto');
const { readStudents, writeStudents, publicStudent } = require('../utils/store');
const { COURSES } = require('../utils/courses');
const { validateStudent } = require('../utils/validation');
const { requireRole } = require('../middleware/auth');
const router = express.Router();
const admin = requireRole('admin');
const studentOnly = requireRole('student');
function makeRecord(body, existing = {}) {
  const subjects = COURSES[body.course].map((name, i) => ({ name, marks: Number((body.marks || [0,0,0,0])[i]) }));
  return { ...existing, name: body.name.trim(), dob: body.dob, gender: body.gender, usn: body.usn.trim().toUpperCase(), phone: body.phone.trim(), email: (body.email || '').trim(), course: body.course, section: body.section, subjects, attendance: { attended: body.attended === undefined ? 0 : Number(body.attended), total: 50 } };
}
router.get('/me', studentOnly, (req, res) => {
  const student = readStudents().find(s => s.id === req.session.user.studentId);
  if (!student) return res.status(404).json({ success: false, message: 'Student record not found' });
  res.json({ success: true, student: publicStudent(student) });
});
router.patch('/me', studentOnly, (req, res) => {
  const allowed = ['name', 'dob', 'phone', 'email', 'gender'];
  const keys = Object.keys(req.body || {});
  if (!keys.length || keys.some(k => !allowed.includes(k))) return res.status(400).json({ success: false, message: 'Students may update only name, phone, email and gender' });
  const errors = validateStudent(req.body, { partial: true });
  if (errors.length) return res.status(400).json({ success: false, errors });
  const all = readStudents();
  const index = all.findIndex(s => s.id === req.session.user.studentId);
  if (index < 0) return res.status(404).json({ success: false, message: 'Student record not found' });
  for (const key of keys) all[index][key] = typeof req.body[key] === 'string' ? req.body[key].trim() : req.body[key];
  all[index].updatedAt = new Date().toISOString();
  writeStudents(all);
  res.json({ success: true, student: publicStudent(all[index]) });
});
router.patch('/me/password', studentOnly, async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 72) return res.status(400).json({ success: false, message: 'Provide current password and a new password of 8 to 72 characters' });
  const all = readStudents(); const index = all.findIndex(s => s.id === req.session.user.studentId);
  if (index < 0 || !await bcrypt.compare(currentPassword, all[index].passwordHash)) return res.status(401).json({ success: false, message: 'Current password is incorrect' });
  all[index].passwordHash = await bcrypt.hash(newPassword, 10); writeStudents(all);
  res.json({ success: true, message: 'Password updated' });
});
router.get('/', admin, (req, res) => {
  const { course, search } = req.query; let students = readStudents();
  if (course && course !== 'ALL') students = students.filter(s => s.course === course);
  if (search) { const q = String(search).toLowerCase(); students = students.filter(s => s.name.toLowerCase().includes(q) || s.usn.toLowerCase().includes(q)); }
  res.json({ success: true, count: students.length, students: students.map(publicStudent) });
});
router.post('/', admin, async (req, res) => {
  const errors = validateStudent(req.body || {});
  if (!req.body?.password) errors.push('Initial student password is required');
  if (errors.length) return res.status(400).json({ success: false, errors });
  const all = readStudents();
  if (all.some(s => s.usn.toUpperCase() === req.body.usn.trim().toUpperCase())) return res.status(409).json({ success: false, message: 'USN already exists' });
  const record = makeRecord(req.body);
  record.id = randomUUID(); record.passwordHash = await bcrypt.hash(req.body.password, 10); record.createdAt = new Date().toISOString();
  all.push(record); writeStudents(all);
  res.status(201).json({ success: true, message: 'Student created', student: publicStudent(record) });
});
router.get('/:id', admin, (req, res) => {
  const student = readStudents().find(s => s.id === req.params.id);
  if (!student) return res.status(404).json({ success: false, message: 'Student not found' });
  res.json({ success: true, student: publicStudent(student) });
});
router.put('/:id', admin, async (req, res) => {
  const errors = validateStudent(req.body || {});
  if (req.body?.password !== undefined && req.body.password !== '' && (req.body.password.length < 8 || req.body.password.length > 72)) errors.push('Password must contain 8 to 72 characters');
  if (errors.length) return res.status(400).json({ success: false, errors });
  const all = readStudents(); const index = all.findIndex(s => s.id === req.params.id);
  if (index < 0) return res.status(404).json({ success: false, message: 'Student not found' });
  if (all.some((s, i) => i !== index && s.usn.toUpperCase() === req.body.usn.trim().toUpperCase())) return res.status(409).json({ success: false, message: 'USN already exists' });
  const updated = makeRecord(req.body, all[index]);
  updated.id = all[index].id; updated.createdAt = all[index].createdAt; updated.updatedAt = new Date().toISOString();
  if (req.body.password) updated.passwordHash = await bcrypt.hash(req.body.password, 10);
  all[index] = updated; writeStudents(all);
  res.json({ success: true, message: 'Student updated', student: publicStudent(updated) });
});
router.delete('/:id', admin, (req, res) => {
  const all = readStudents(); const next = all.filter(s => s.id !== req.params.id);
  if (next.length === all.length) return res.status(404).json({ success: false, message: 'Student not found' });
  writeStudents(next); res.json({ success: true, message: 'Student deleted' });
});
module.exports = router;
