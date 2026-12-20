const { COURSES, USN_BRANCH } = require('./courses');
const USN_PATTERN = /^[1-4]VV\d{2}(CS|EC|EE|CV|ME|AI)\d{3}$/i;
const PHONE_PATTERN = /^[6-9]\d{9}$/;
function validateStudent(input, { partial = false } = {}) {
  const errors = [];
  const required = ['name', 'dob', 'gender', 'usn', 'phone', 'course', 'section'];
  if (!partial) for (const key of required) if (input[key] === undefined || String(input[key]).trim() === '') errors.push(`${key} is required`);
  if (input.name !== undefined && (typeof input.name !== 'string' || input.name.trim().length < 2 || input.name.trim().length > 60)) errors.push('Name must contain 2 to 60 characters');
  if (input.dob !== undefined) {
    const date = new Date(`${input.dob}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.dob) || Number.isNaN(date.getTime()) || date.toISOString().slice(0,10) !== input.dob || date > new Date()) errors.push('DOB must be a valid date and cannot be in the future');
  }
  if (input.gender !== undefined && !['Male', 'Female', 'Other'].includes(input.gender)) errors.push('Gender must be Male, Female or Other');
  if (input.usn !== undefined && (typeof input.usn !== 'string' || !USN_PATTERN.test(input.usn.trim()))) errors.push('USN must follow a 10-character format such as 4VV24CS055');
  if (input.phone !== undefined && !PHONE_PATTERN.test(String(input.phone).trim())) errors.push('Phone must be a valid 10-digit Indian mobile number');
  if (input.email !== undefined && input.email !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) errors.push('Enter a valid email address');
  if (input.course !== undefined && !Object.hasOwn(COURSES, input.course)) errors.push('Select a valid department');
  if (input.course && input.usn && USN_PATTERN.test(input.usn.trim())) {
    const branch = input.usn.trim().toUpperCase().slice(5, 7);
    if (USN_BRANCH[input.course] !== branch) errors.push(`USN branch code does not match ${input.course}`);
  }
  if (input.section !== undefined && !['A', 'B', 'C', 'D'].includes(input.section)) errors.push('Section must be A, B, C or D');
  if (input.attended !== undefined && (!Number.isInteger(Number(input.attended)) || Number(input.attended) < 0 || Number(input.attended) > 50)) errors.push('Attended classes must be a whole number from 0 to 50');
  if (input.marks !== undefined) {
    if (!Array.isArray(input.marks) || input.marks.length !== 4) errors.push('Exactly four subject marks are required');
    else input.marks.forEach((mark, i) => { if (!Number.isInteger(Number(mark)) || Number(mark) < 0 || Number(mark) > 100) errors.push(`Subject ${i + 1} mark must be a whole number from 0 to 100`); });
  }
  if (input.password !== undefined && (typeof input.password !== 'string' || input.password.length < 8 || input.password.length > 72)) errors.push('Password must contain 8 to 72 characters');
  return errors;
}
module.exports = { validateStudent, USN_PATTERN, PHONE_PATTERN };
