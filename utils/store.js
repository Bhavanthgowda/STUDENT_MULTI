const fs = require('fs');
const path = require('path');
const DATA_DIR = path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'students.json');
function ensureDataFile() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, '[]\n', 'utf8');
}
function readStudents() {
  ensureDataFile();
  const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  if (!Array.isArray(data)) throw new Error('data/students.json must contain an array');
  return data;
}
function writeStudents(students) {
  ensureDataFile();
  const temp = `${DATA_FILE}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(students, null, 2) + '\n', 'utf8');
  fs.renameSync(temp, DATA_FILE);
}
function publicStudent(student) {
  if (!student) return null;
  const { passwordHash, ...safe } = student;
  return safe;
}
module.exports = { ensureDataFile, readStudents, writeStudents, publicStudent };
