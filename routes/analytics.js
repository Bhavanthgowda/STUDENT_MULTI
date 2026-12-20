const express = require('express');
const { readStudents, publicStudent } = require('../utils/store');
const { requireRole } = require('../middleware/auth');
const router = express.Router();
router.use(requireRole('admin'));
function average(s) { return s.subjects.reduce((sum, sub) => sum + sub.marks, 0) / 4; }
function isCritical(s) {
  const reasons = [];
  if ((s.attendance.attended / 50) * 100 < 75) reasons.push('Attendance below 75%');
  const low = s.subjects.filter(sub => sub.marks < 35);
  if (low.length) reasons.push(`Below 35 in: ${low.map(x => x.name).join(', ')}`);
  if (average(s) < 40) reasons.push('Average marks below 40');
  return reasons;
}
router.get('/summary', (req, res) => {
  const students = readStudents();
  const critical = students.map(s => ({ ...publicStudent(s), average: Number(average(s).toFixed(2)), reasons: isCritical(s) })).filter(s => s.reasons.length);
  res.json({ success: true, totalStudents: students.length, criticalCount: critical.length, departmentCounts: Object.fromEntries([...new Set(students.map(s => s.course))].map(c => [c, students.filter(s => s.course === c).length])), criticalStudents: critical });
});
router.get('/critical', (req, res) => {
  const students = readStudents().map(s => ({ ...publicStudent(s), average: Number(average(s).toFixed(2)), reasons: isCritical(s) })).filter(s => s.reasons.length);
  res.json({ success: true, count: students.length, students });
});
router.get('/top-performers', (req, res) => {
  const students = readStudents(); const result = {};
  for (const course of [...new Set(students.map(s => s.course))]) result[course] = students.filter(s => s.course === course).sort((a,b) => average(b)-average(a)).slice(0,3).map(s => ({ ...publicStudent(s), average: Number(average(s).toFixed(2)) }));
  res.json({ success: true, departments: result });
});
module.exports = router;
