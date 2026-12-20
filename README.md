# VVCE Student Management System — Multi-Environment DevOps Project

## Application
A Node.js + Express role-based student management system. It uses JSON file persistence so the project can run without a database service.

### Roles
- **Admin:** create, view, search, update and delete students; manage marks and attendance; view critical students and top performers.
- **Student:** view their own profile and academic details; update their own name, phone, email and gender; change their password. Students cannot edit USN, department, marks or attendance.

### Departments and subjects
The six departments are CSE, ECE, EEE, CV, MECH and AIML. Each department has four default subject labels in `utils/courses.js`; edit those labels to match the current syllabus.

### Validation and critical rules
- Marks: whole numbers from 0 to 100.
- Attendance: whole number from 0 to 50; total classes is fixed at 50.
- USN: 10-character VVCE-style format, with branch code matching the selected department.
- Phone: valid 10-digit Indian mobile number.
- DOB: valid date, not in the future.
- Duplicate USN is rejected.
- A student is critical when attendance is below 75%, any subject mark is below 35, or the four-subject average is below 40.

## Run locally
1. Install Node.js 22 or later.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and change the session secret and admin password.
4. Run `npm start`.
5. Open `http://localhost:3000`.

Default local demo admin: `admin` / `Admin@123`. Change this before sharing or public deployment. Admin creates student accounts and sets their initial passwords.

## DevOps flow
GitHub → Jenkins → Docker image build → DEV → TEST → Newman API tests → PROD.

One Docker build is tagged as `student-management:dev`, `student-management:test`, and `student-management:prod`. Jenkins deploys these to host ports 3001, 3002 and 3003. TEST is reset for a clean automated test run. PROD deployment occurs only after Newman succeeds.

## Jenkins prerequisites
- Jenkins agent is a Windows machine with Docker Desktop / Docker CLI available.
- Jenkins job is a Pipeline job connected to this repository, branch `*/main`, script path `Jenkinsfile`.
- The pipeline uses Windows `bat` and `powershell` steps.
- For a real deployment, move `ADMIN_PASSWORD` and `SESSION_SECRET` from the Jenkinsfile into Jenkins Credentials and inject them as environment variables.

## Important demo limitation
This project uses Express's in-memory session store and JSON-file persistence to keep the DevOps demonstration simple. It is suitable for a college demonstration on one running container per environment, not a multi-replica production service. Use a shared session store and database for a real production deployment.
