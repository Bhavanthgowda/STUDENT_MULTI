
const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const app = express();

const PORT = process.env.PORT || 3000;
const ENVIRONMENT = process.env.NODE_ENV || "development";
const JWT_SECRET = process.env.JWT_SECRET || "student-management-secret-key";

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "students.json");
const REPORT_FILE = path.join(DATA_DIR, "test-report.json");

if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify([], null, 2));
}

function readStudents() {
    try {
        return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    } catch {
        return [];
    }
}

function saveStudents(students) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(students, null, 2));
}

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";

const departments = ["CSE", "ECE", "EEE", "CV", "MECH", "AIML"];

function generateToken(user) {
    return jwt.sign(
        {
            id: user.id,
            role: user.role,
            usn: user.usn || null
        },
        JWT_SECRET,
        { expiresIn: "8h" }
    );
}

function authenticate(req, res, next) {
    const header = req.headers.authorization;

    if (!header || !header.startsWith("Bearer ")) {
        return res.status(401).json({
            success: false,
            message: "Authentication required"
        });
    }

    try {
        req.user = jwt.verify(header.split(" ")[1], JWT_SECRET);
        next();
    } catch {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired token"
        });
    }
}

function adminOnly(req, res, next) {
    if (req.user.role !== "admin") {
        return res.status(403).json({
            success: false,
            message: "Admin access required"
        });
    }
    next();
}

function studentOnly(req, res, next) {
    if (req.user.role !== "student") {
        return res.status(403).json({
            success: false,
            message: "Student access required"
        });
    }
    next();
}

function validateStudent(data, updating = false) {
    const errors = [];

    const required = [
        "name",
        "usn",
        "department",
        "phone",
        "dob",
        "subjects",
        "attendance"
    ];

    if (!updating) {
        required.forEach(field => {
            if (data[field] === undefined || data[field] === null || data[field] === "") {
                errors.push(`${field} is required`);
            }
        });
    }

    if (data.usn && !/^[A-Za-z0-9]{10}$/.test(data.usn)) {
        errors.push("USN must contain exactly 10 letters or numbers");
    }

    if (data.department && !departments.includes(data.department)) {
        errors.push("Invalid department");
    }

    if (data.phone && !/^[6-9]\d{9}$/.test(data.phone)) {
        errors.push("Phone number must be a valid 10-digit Indian mobile number");
    }

    if (data.dob) {
        const date = new Date(data.dob);
        if (Number.isNaN(date.getTime()) || date > new Date()) {
            errors.push("Invalid date of birth");
        }
    }

    if (data.subjects !== undefined) {
        if (!Array.isArray(data.subjects) || data.subjects.length !== 4) {
            errors.push("Exactly four subjects are required");
        } else {
            data.subjects.forEach((subject, index) => {
                if (
                    !subject.name ||
                    typeof subject.marks !== "number" ||
                    subject.marks < 0 ||
                    subject.marks > 100
                ) {
                    errors.push(`Subject ${index + 1}: provide a name and marks between 0 and 100`);
                }
            });
        }
    }

    if (data.attendance !== undefined) {
        if (
            !Number.isInteger(data.attendance) ||
            data.attendance < 0 ||
            data.attendance > 50
        ) {
            errors.push("Attendance must be an integer between 0 and 50");
        }
    }

    return errors;
}

function calculateDetails(student) {
    const subjects = student.subjects || [];
    const total = subjects.reduce((sum, subject) => sum + subject.marks, 0);
    const average = subjects.length ? total / subjects.length : 0;
    const attendancePercentage = (student.attendance / 50) * 100;

    const reasons = [];

    if (attendancePercentage < 75) {
        reasons.push("Low attendance");
    }

    if (subjects.some(subject => subject.marks < 35)) {
        reasons.push("Subject marks below 35");
    }

    if (average < 40) {
        reasons.push("Average marks below 40");
    }

    return {
        totalMarks: total,
        average: Number(average.toFixed(2)),
        attendancePercentage: Number(attendancePercentage.toFixed(2)),
        critical: reasons.length > 0,
        criticalReasons: reasons
    };
}

function publicStudent(student) {
    const { password, ...safeStudent } = student;
    return {
        ...safeStudent,
        ...calculateDetails(student)
    };
}

// --------------------------------------------------
// BASIC ROUTES
// --------------------------------------------------

app.get("/api/health", (req, res) => {
    res.json({
        status: "UP",
        environment: ENVIRONMENT,
        application: "Student Management System"
    });
});

app.get("/api/environment", (req, res) => {
    res.json({
        environment: ENVIRONMENT,
        application: "Student Management System",
        port: PORT
    });
});

// --------------------------------------------------
// AUTHENTICATION
// --------------------------------------------------

app.post("/api/auth/login", async (req, res) => {
    try {
        const { username, password, role } = req.body;

        if (!username || !password || !role) {
            return res.status(400).json({
                success: false,
                message: "Username, password and role are required"
            });
        }

        if (role === "admin") {
            const valid =
                username === ADMIN_USERNAME &&
                password === ADMIN_PASSWORD;

            if (!valid) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid admin credentials"
                });
            }

            const user = {
                id: "admin",
                role: "admin"
            };

            return res.json({
                success: true,
                message: "Admin login successful",
                token: generateToken(user),
                user
            });
        }

        if (role === "student") {
            const students = readStudents();

            const student = students.find(
                item => item.usn.toLowerCase() === username.toLowerCase()
            );

            if (!student) {
                return res.status(401).json({
                    success: false,
                    message: "Student not found"
                });
            }

            const valid = await bcrypt.compare(password, student.password);

            if (!valid) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid student credentials"
                });
            }

            const user = {
                id: student.id,
                usn: student.usn,
                role: "student"
            };

            return res.json({
                success: true,
                message: "Student login successful",
                token: generateToken(user),
                user: {
                    id: student.id,
                    name: student.name,
                    usn: student.usn,
                    role: "student"
                }
            });
        }

        return res.status(400).json({
            success: false,
            message: "Role must be admin or student"
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Login failed"
        });
    }
});

// --------------------------------------------------
// ADMIN STUDENT MANAGEMENT
// --------------------------------------------------

app.get("/api/students", authenticate, adminOnly, (req, res) => {
    let students = readStudents();

    const { department, search } = req.query;

    if (department) {
        students = students.filter(
            student => student.department === department
        );
    }

    if (search) {
        const term = search.toLowerCase();
        students = students.filter(student =>
            student.name.toLowerCase().includes(term) ||
            student.usn.toLowerCase().includes(term)
        );
    }

    res.json(students.map(publicStudent));
});

app.post("/api/students", authenticate, adminOnly, async (req, res) => {
    try {
        const errors = validateStudent(req.body);

        if (errors.length) {
            return res.status(400).json({
                success: false,
                errors
            });
        }

        const students = readStudents();

        if (students.some(student =>
            student.usn.toLowerCase() === req.body.usn.toLowerCase()
        )) {
            return res.status(409).json({
                success: false,
                message: "USN already exists"
            });
        }

        const password = await bcrypt.hash(
            req.body.password || "1234",
            10
        );

        const student = {
            id: Date.now().toString(),
            name: req.body.name.trim(),
            usn: req.body.usn.trim().toUpperCase(),
            department: req.body.department,
            phone: req.body.phone,
            dob: req.body.dob,
            email: req.body.email || "",
            address: req.body.address || "",
            subjects: req.body.subjects,
            attendance: req.body.attendance,
            password,
            createdAt: new Date().toISOString()
        };

        students.push(student);
        saveStudents(students);

        res.status(201).json({
            success: true,
            message: "Student added successfully",
            student: publicStudent(student)
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to add student"
        });
    }
});

app.get("/api/students/:id", authenticate, adminOnly, (req, res) => {
    const student = readStudents().find(
        item => item.id === req.params.id
    );

    if (!student) {
        return res.status(404).json({
            success: false,
            message: "Student not found"
        });
    }

    res.json(publicStudent(student));
});

app.put("/api/students/:id", authenticate, adminOnly, async (req, res) => {
    try {
        const students = readStudents();
        const index = students.findIndex(
            item => item.id === req.params.id
        );

        if (index === -1) {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        const allowed = [
            "name",
            "usn",
            "department",
            "phone",
            "dob",
            "email",
            "address",
            "subjects",
            "attendance"
        ];

        const updates = {};

        allowed.forEach(field => {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        });

        const updated = {
            ...students[index],
            ...updates
        };

        const errors = validateStudent(updated, true);

        if (errors.length) {
            return res.status(400).json({
                success: false,
                errors
            });
        }

        if (
            students.some((student, i) =>
                i !== index &&
                student.usn.toLowerCase() === updated.usn.toLowerCase()
            )
        ) {
            return res.status(409).json({
                success: false,
                message: "USN already exists"
            });
        }

        students[index] = {
            ...updated,
            usn: updated.usn.toUpperCase()
        };

        saveStudents(students);

        res.json({
            success: true,
            message: "Student updated successfully",
            student: publicStudent(students[index])
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to update student"
        });
    }
});

app.delete("/api/students/:id", authenticate, adminOnly, (req, res) => {
    const students = readStudents();
    const filtered = students.filter(
        student => student.id !== req.params.id
    );

    if (filtered.length === students.length) {
        return res.status(404).json({
            success: false,
            message: "Student not found"
        });
    }

    saveStudents(filtered);

    res.json({
        success: true,
        message: "Student deleted successfully"
    });
});

// --------------------------------------------------
// STUDENT SELF-SERVICE
// --------------------------------------------------

app.get("/api/student/profile", authenticate, studentOnly, (req, res) => {
    const student = readStudents().find(
        item => item.id === req.user.id
    );

    if (!student) {
        return res.status(404).json({
            success: false,
            message: "Student not found"
        });
    }

    res.json({
        success: true,
        student: publicStudent(student)
    });
});

app.put("/api/student/profile", authenticate, studentOnly, (req, res) => {
    const students = readStudents();
    const index = students.findIndex(
        item => item.id === req.user.id
    );

    if (index === -1) {
        return res.status(404).json({
            success: false,
            message: "Student not found"
        });
    }

    const allowed = ["phone", "email", "address"];
    const updates = {};

    allowed.forEach(field => {
        if (req.body[field] !== undefined) {
            updates[field] = req.body[field];
        }
    });

    if (
        updates.phone !== undefined &&
        !/^[6-9]\d{9}$/.test(updates.phone)
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid phone number"
        });
    }

    students[index] = {
        ...students[index],
        ...updates
    };

    saveStudents(students);

    res.json({
        success: true,
        message: "Profile updated successfully",
        student: publicStudent(students[index])
    });
});

app.put("/api/student/change-password", authenticate, studentOnly, async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword || newPassword.length < 4) {
        return res.status(400).json({
            success: false,
            message: "Provide the current password and a new password of at least 4 characters"
        });
    }

    const students = readStudents();
    const index = students.findIndex(
        item => item.id === req.user.id
    );

    if (index === -1) {
        return res.status(404).json({
            success: false,
            message: "Student not found"
        });
    }

    const valid = await bcrypt.compare(
        currentPassword,
        students[index].password
    );

    if (!valid) {
        return res.status(401).json({
            success: false,
            message: "Current password is incorrect"
        });
    }

    students[index].password = await bcrypt.hash(newPassword, 10);
    saveStudents(students);

    res.json({
        success: true,
        message: "Password changed successfully"
    });
});

// --------------------------------------------------
// ADMIN ANALYTICS
// --------------------------------------------------

app.get("/api/analytics", authenticate, adminOnly, (req, res) => {
    const students = readStudents();
    const enriched = students.map(student => ({
        ...student,
        ...calculateDetails(student)
    }));

    const departmentStats = departments.map(department => {
        const list = enriched.filter(
            student => student.department === department
        );

        const average = list.length
            ? list.reduce((sum, item) => sum + item.average, 0) / list.length
            : 0;

        return {
            department,
            studentCount: list.length,
            averageMarks: Number(average.toFixed(2))
        };
    });

    const toppers = [...enriched]
        .sort((a, b) => b.average - a.average)
        .slice(0, 5)
        .map(publicStudent);

    const criticalStudents = enriched
        .filter(student => student.critical)
        .map(publicStudent);

    res.json({
        totalStudents: students.length,
        criticalCount: criticalStudents.length,
        departmentStats,
        toppers,
        criticalStudents
    });
});

// --------------------------------------------------
// TEST REPORT
// --------------------------------------------------

app.get("/api/test-report", (req, res) => {
    if (ENVIRONMENT !== "test") {
        return res.status(403).json({
            success: false,
            message: "Test report is available only in TEST environment"
        });
    }

    if (!fs.existsSync(REPORT_FILE)) {
        return res.json({
            total: 0,
            passed: 0,
            failed: 0,
            tests: []
        });
    }

    try {
        res.json(JSON.parse(fs.readFileSync(REPORT_FILE, "utf8")));
    } catch {
        res.status(500).json({
            success: false,
            message: "Unable to read test report"
        });
    }
});

// --------------------------------------------------
// FRONTEND FALLBACK
// --------------------------------------------------

app.get("*", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

// --------------------------------------------------
// SERVER
// --------------------------------------------------

app.listen(PORT, "0.0.0.0", () => {
    console.log(
        `Student Management System running on ${PORT} (${ENVIRONMENT})`
    );
});
