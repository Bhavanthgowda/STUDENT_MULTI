
const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const ENVIRONMENT = process.env.NODE_ENV || "development";
const JWT_SECRET = process.env.JWT_SECRET || "student-management-secret-key";
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";

const DEPARTMENTS = ["CSE", "ECE", "EEE", "CV", "MECH", "AIML"];

const BRANCH_SUBJECTS = {
    CSE: ["Python Programming", "Database Management Systems", "Computer Networks", "Operating Systems"],
    ECE: ["Digital Electronics", "Signals and Systems", "Analog Electronics", "Communication Systems"],
    EEE: ["Electrical Machines", "Power Systems", "Control Systems", "Power Electronics"],
    CV: ["Structural Engineering", "Geotechnical Engineering", "Transportation Engineering", "Environmental Engineering"],
    MECH: ["Engineering Thermodynamics", "Fluid Mechanics", "Manufacturing Technology", "Machine Design"],
    AIML: ["Python Programming", "Data Structures", "Artificial Intelligence", "Machine Learning"]
};

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "students.json");
const REPORT_FILE = path.join(DATA_DIR, "test-report.json");

fs.mkdirSync(DATA_DIR, { recursive: true });

if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, "[]", "utf8");
}

function readStudents() {
    try {
        const value = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
        return Array.isArray(value) ? value : [];
    } catch (error) {
        console.error("Could not read student data:", error.message);
        return [];
    }
}

function saveStudents(students) {
    const temporaryFile = DATA_FILE + ".tmp";
    fs.writeFileSync(temporaryFile, JSON.stringify(students, null, 2), "utf8");
    fs.renameSync(temporaryFile, DATA_FILE);
}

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
    const header = req.headers.authorization || "";

    if (!header.startsWith("Bearer ")) {
        return res.status(401).json({
            success: false,
            message: "Authentication required"
        });
    }

    try {
        req.user = jwt.verify(header.slice(7), JWT_SECRET);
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

function assignedSubjects(department) {
    return (BRANCH_SUBJECTS[department] || []).map(name => name);
}

function normalizeSubjects(department, supplied) {
    const names = assignedSubjects(department);

    return names.map((name, index) => ({
        name,
        marks: Number(supplied?.[index]?.marks)
    }));
}

function validateStudent(data, isNew = false) {
    const errors = [];

    const required = [
        "name",
        "usn",
        "department",
        "phone",
        "dob",
        "attendance"
    ];

    if (isNew) {
        required.forEach(key => {
            if (
                data[key] === undefined ||
                data[key] === null ||
                String(data[key]).trim() === ""
            ) {
                errors.push(`${key} is required`);
            }
        });
    }

    if (
        data.name !== undefined &&
        !/^[A-Za-z][A-Za-z .'-]{1,59}$/.test(String(data.name).trim())
    ) {
        errors.push("Name must contain 2-60 valid characters");
    }

    if (
        data.usn !== undefined &&
        !/^.{10}$/.test(String(data.usn).trim())
    ) {
        errors.push("USN must contain exactly 10 characters");
    }

    if (
        data.department !== undefined &&
        !DEPARTMENTS.includes(data.department)
    ) {
        errors.push("Select a valid department");
    }

    if (
        data.phone !== undefined &&
        !/^[6-9]\d{9}$/.test(String(data.phone))
    ) {
        errors.push("Phone number must be a valid 10-digit Indian mobile number");
    }

    if (
        data.email &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.email))
    ) {
        errors.push("Enter a valid email address");
    }

    if (data.dob !== undefined) {
        const date = new Date(`${data.dob}T00:00:00`);

        if (
            !/^\d{4}-\d{2}-\d{2}$/.test(String(data.dob)) ||
            Number.isNaN(date.getTime()) ||
            date >= new Date()
        ) {
            errors.push("Enter a valid date of birth");
        }
    }

    if (
        data.attendance !== undefined &&
        (
            !Number.isInteger(Number(data.attendance)) ||
            Number(data.attendance) < 0 ||
            Number(data.attendance) > 50
        )
    ) {
        errors.push("Attendance must be a whole number from 0 to 50");
    }

    if (data.subjects !== undefined) {
        if (!Array.isArray(data.subjects) || data.subjects.length !== 4) {
            errors.push("Exactly four subject marks are required");
        } else {
            data.subjects.forEach((subject, index) => {
                const marks = Number(subject?.marks);

                if (
                    !Number.isInteger(marks) ||
                    marks < 0 ||
                    marks > 100
                ) {
                    errors.push(
                        `Subject ${index + 1} marks must be a whole number from 0 to 100`
                    );
                }
            });
        }
    }

    return errors;
}

function calculateDetails(student) {
    const subjects = Array.isArray(student.subjects)
        ? student.subjects
        : [];

    const totalMarks = subjects.reduce(
        (sum, subject) => sum + Number(subject.marks || 0),
        0
    );

    const average = subjects.length
        ? totalMarks / subjects.length
        : 0;

    const attendance = Number(student.attendance || 0);
    const attendancePercentage = attendance / 50 * 100;

    const criticalReasons = [];

    if (attendancePercentage < 75) {
        criticalReasons.push("Low attendance");
    }

    if (subjects.some(subject => Number(subject.marks) < 35)) {
        criticalReasons.push("Subject marks below 35");
    }

    if (average < 40) {
        criticalReasons.push("Average marks below 40");
    }

    const strengths = subjects
        .filter(subject => Number(subject.marks) >= 75)
        .map(subject => subject.name);

    const weakSubjects = subjects
        .filter(subject => Number(subject.marks) < 50)
        .map(subject => subject.name);

    const suggestions = [];

    if (attendancePercentage < 75) {
        suggestions.push("Improve attendance to at least 75%.");
    }

    if (weakSubjects.length) {
        suggestions.push(`Focus on improving: ${weakSubjects.join(", ")}.`);
    }

    if (!suggestions.length) {
        suggestions.push("Maintain consistent study habits and attendance.");
    }

    let performanceLevel =
        average >= 85 ? "Excellent" :
        average >= 70 ? "Very Good" :
        average >= 50 ? "Good" :
        average >= 40 ? "Average" :
        "Needs Improvement";

    return {
        totalMarks,
        maximumMarks: subjects.length * 100,
        average: Number(average.toFixed(2)),
        attendancePercentage: Number(attendancePercentage.toFixed(2)),
        critical: criticalReasons.length > 0,
        criticalReasons,
        strengths,
        weakSubjects,
        suggestions,
        performanceLevel
    };
}

function publicStudent(student) {
    const { password, ...safe } = student;

    return {
        ...safe,
        ...calculateDetails(student)
    };
}

function findStudent(id) {
    return readStudents().find(
        student => String(student.id) === String(id)
    );
}

function buildReport(student) {
    const details = calculateDetails(student);

    return {
        student: {
            name: student.name,
            usn: student.usn,
            department: student.department,
            dob: student.dob,
            phone: student.phone,
            email: student.email || "",
            address: student.address || ""
        },
        subjects: (student.subjects || []).map(subject => ({
            name: subject.name,
            marks: Number(subject.marks)
        })),
        totalMarks: details.totalMarks,
        maximumMarks: details.maximumMarks,
        average: details.average,
        attendance: Number(student.attendance || 0),
        attendancePercentage: details.attendancePercentage,
        performanceLevel: details.performanceLevel,
        critical: details.critical,
        criticalReasons: details.criticalReasons,
        strengths: details.strengths,
        weakSubjects: details.weakSubjects,
        suggestions: details.suggestions
    };
}

function pdfEscape(value) {
    return String(value)
        .replace(/\\/g, "\\\\")
        .replace(/\(/g, "\\(")
        .replace(/\)/g, "\\)")
        .replace(/[^\x20-\x7E]/g, "?");
}

function createPdf(lines) {
    const commands = [
        "BT",
        "/F1 11 Tf",
        "50 790 Td",
        "15 TL"
    ];

    lines.forEach((line, index) => {
        if (index) commands.push("T*");
        commands.push(`(${pdfEscape(line)}) Tj`);
    });

    commands.push("ET");

    const stream = commands.join("\n");

    const objects = [
        "<< /Type /Catalog /Pages 2 0 R >>",
        "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
        "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
        `<< /Length ${Buffer.byteLength(stream, "utf8")} >>\nstream\n${stream}\nendstream`
    ];

    let pdf = "%PDF-1.4\n";
    const offsets = [0];

    objects.forEach((object, index) => {
        offsets.push(Buffer.byteLength(pdf, "utf8"));
        pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    });

    const xrefOffset = Buffer.byteLength(pdf, "utf8");

    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;

    for (let i = 1; i < offsets.length; i++) {
        pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
    }

    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

    return Buffer.from(pdf, "utf8");
}

// --------------------------------------------------
// STATUS AND ENVIRONMENT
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
// LOGIN - ADMIN AND STUDENT ONLY
// --------------------------------------------------

app.post("/api/auth/login", async (req, res) => {
    try {
        const { username, password, role } = req.body || {};

        if (!username || !password || !role) {
            return res.status(400).json({
                success: false,
                message: "Username, password and role are required"
            });
        }

        if (role === "admin") {
            if (
                username !== ADMIN_USERNAME ||
                password !== ADMIN_PASSWORD
            ) {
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

        if (role !== "student") {
            return res.status(400).json({
                success: false,
                message: "Role must be admin or student"
            });
        }

        const student = readStudents().find(
            item =>
                String(item.usn).toLowerCase() ===
                String(username).trim().toLowerCase()
        );

        if (!student) {
            return res.status(401).json({
                success: false,
                message: "Student not found"
            });
        }

        const valid = student.password
            ? await bcrypt.compare(String(password), student.password)
            : false;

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

    } catch (error) {
        console.error("Login error:", error);

        return res.status(500).json({
            success: false,
            message: "Login failed"
        });
    }
});

// --------------------------------------------------
// ADMIN - STUDENT MANAGEMENT
// --------------------------------------------------

app.get("/api/students", authenticate, adminOnly, (req, res) => {
    let students = readStudents();

    if (req.query.department) {
        students = students.filter(
            student => student.department === req.query.department
        );
    }

    if (req.query.search) {
        const term = String(req.query.search).toLowerCase();

        students = students.filter(student =>
            String(student.name).toLowerCase().includes(term) ||
            String(student.usn).toLowerCase().includes(term)
        );
    }

    res.json(students.map(publicStudent));
});

app.post("/api/students", authenticate, adminOnly, async (req, res) => {
    try {
        const body = req.body || {};

        if (!DEPARTMENTS.includes(body.department)) {
            return res.status(400).json({
                success: false,
                message: "Select a valid department"
            });
        }

        const subjects = normalizeSubjects(
            body.department,
            body.subjects
        );

        const candidate = {
            ...body,
            subjects
        };

        const errors = validateStudent(candidate, true);

        if (errors.length) {
            return res.status(400).json({
                success: false,
                message: errors.join("; "),
                errors
            });
        }

        const students = readStudents();
        const usn = String(body.usn).trim().toUpperCase();

        if (students.some(
            item => String(item.usn).toUpperCase() === usn
        )) {
            return res.status(409).json({
                success: false,
                message: "USN already exists"
            });
        }

        const password = await bcrypt.hash(
            String(body.password || "1234"),
            10
        );

        const student = {
            id: Date.now().toString(),
            name: String(body.name).trim(),
            usn,
            department: body.department,
            phone: String(body.phone),
            dob: body.dob,
            email: String(body.email || "").trim(),
            address: String(body.address || "").trim(),
            subjects,
            attendance: Number(body.attendance),
            password,
            createdAt: new Date().toISOString()
        };

        students.push(student);
        saveStudents(students);

        return res.status(201).json({
            success: true,
            message: "Student added successfully",
            student: publicStudent(student)
        });

    } catch (error) {
        console.error("Create student error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to add student"
        });
    }
});

app.get("/api/students/:id", authenticate, adminOnly, (req, res) => {
    const student = findStudent(req.params.id);

    if (!student) {
        return res.status(404).json({
            success: false,
            message: "Student not found"
        });
    }

    res.json(publicStudent(student));
});

app.put("/api/students/:id", authenticate, adminOnly, (req, res) => {
    const students = readStudents();

    const index = students.findIndex(
        item => String(item.id) === String(req.params.id)
    );

    if (index < 0) {
        return res.status(404).json({
            success: false,
            message: "Student not found"
        });
    }

    const body = req.body || {};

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
        if (body[field] !== undefined) {
            updates[field] = body[field];
        }
    });

    const department =
        updates.department || students[index].department;

    if (!DEPARTMENTS.includes(department)) {
        return res.status(400).json({
            success: false,
            message: "Select a valid department"
        });
    }

    const sourceSubjects =
        updates.subjects || students[index].subjects;

    updates.subjects = normalizeSubjects(
        department,
        sourceSubjects
    );

    const updated = {
        ...students[index],
        ...updates,
        department,
        usn: String(
            updates.usn || students[index].usn
        ).trim().toUpperCase()
    };

    const errors = validateStudent(updated, false);

    if (errors.length) {
        return res.status(400).json({
            success: false,
            message: errors.join("; "),
            errors
        });
    }

    if (students.some(
        (item, i) =>
            i !== index &&
            String(item.usn).toUpperCase() === updated.usn
    )) {
        return res.status(409).json({
            success: false,
            message: "USN already exists"
        });
    }

    students[index] = updated;
    saveStudents(students);

    res.json({
        success: true,
        message: "Student updated successfully",
        student: publicStudent(updated)
    });
});

app.delete("/api/students/:id", authenticate, adminOnly, (req, res) => {
    const students = readStudents();

    const remaining = students.filter(
        item => String(item.id) !== String(req.params.id)
    );

    if (remaining.length === students.length) {
        return res.status(404).json({
            success: false,
            message: "Student not found"
        });
    }

    saveStudents(remaining);

    res.json({
        success: true,
        message: "Student deleted successfully"
    });
});

// --------------------------------------------------
// INDIVIDUAL REPORT, PDF AND WHATSAPP - ADMIN ONLY
// --------------------------------------------------

app.get("/api/students/:id/report", authenticate, adminOnly, (req, res) => {
    const student = findStudent(req.params.id);

    if (!student) {
        return res.status(404).json({
            success: false,
            message: "Student not found"
        });
    }

    res.json({
        success: true,
        report: buildReport(student)
    });
});

app.get("/api/students/:id/report/pdf", authenticate, adminOnly, (req, res) => {
    const student = findStudent(req.params.id);

    if (!student) {
        return res.status(404).json({
            success: false,
            message: "Student not found"
        });
    }

    const report = buildReport(student);

    const lines = [
        "STUDENT ACADEMIC PERFORMANCE REPORT",
        "",
        `Name: ${report.student.name}`,
        `USN: ${report.student.usn}`,
        `Department: ${report.student.department}`,
        `Date of Birth: ${report.student.dob}`,
        "",
        "SUBJECT-WISE MARKS",
        ...report.subjects.map(
            subject => `${subject.name}: ${subject.marks}/100`
        ),
        "",
        `Total Marks: ${report.totalMarks}/${report.maximumMarks}`,
        `Average: ${report.average}%`,
        `Attendance: ${report.attendance}/50 (${report.attendancePercentage}%)`,
        `Performance: ${report.performanceLevel}`,
        `Critical: ${report.critical ? "Yes" : "No"}`,
        `Critical Reasons: ${report.criticalReasons.join(", ") || "None"}`,
        `Strengths: ${report.strengths.join(", ") || "Not identified"}`,
        `Weak Subjects: ${report.weakSubjects.join(", ") || "None"}`,
        "",
        "SUGGESTIONS",
        ...report.suggestions
    ];

    const pdf = createPdf(lines.slice(0, 48));

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
        "Content-Disposition",
        `attachment; filename="Student_Report_${student.usn}.pdf"`
    );

    res.send(pdf);
});

app.get("/api/students/:id/report/whatsapp", authenticate, adminOnly, (req, res) => {
    const student = findStudent(req.params.id);

    if (!student) {
        return res.status(404).json({
            success: false,
            message: "Student not found"
        });
    }

    const report = buildReport(student);

    const message = [
        `Student Performance Report - ${report.student.name}`,
        `USN: ${report.student.usn} | Department: ${report.student.department}`,
        `Average: ${report.average}% | Total: ${report.totalMarks}/${report.maximumMarks}`,
        `Attendance: ${report.attendance}/50 (${report.attendancePercentage}%)`,
        `Performance: ${report.performanceLevel}`,
        `Critical status: ${report.critical ? report.criticalReasons.join(", ") : "Normal"}`,
        `Weak subjects: ${report.weakSubjects.join(", ") || "None"}`
    ].join("\n");

    res.json({
        success: true,
        whatsappUrl: `https://wa.me/?text=${encodeURIComponent(message)}`
    });
});

// --------------------------------------------------
// STUDENT - OWN PROFILE ONLY
// --------------------------------------------------

app.get("/api/student/profile", authenticate, studentOnly, (req, res) => {
    const student = findStudent(req.user.id);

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
        item => String(item.id) === String(req.user.id)
    );

    if (index < 0) {
        return res.status(404).json({
            success: false,
            message: "Student not found"
        });
    }

    const updates = {};

    ["phone", "email", "address"].forEach(field => {
        if (req.body[field] !== undefined) {
            updates[field] = String(req.body[field]).trim();
        }
    });

    if (
        updates.phone !== undefined &&
        !/^[6-9]\d{9}$/.test(updates.phone)
    ) {
        return res.status(400).json({
            success: false,
            message: "Phone number must be a valid 10-digit Indian mobile number"
        });
    }

    if (
        updates.email &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updates.email)
    ) {
        return res.status(400).json({
            success: false,
            message: "Enter a valid email address"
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
    try {
        const { currentPassword, newPassword } = req.body || {};

        if (
            !currentPassword ||
            !newPassword ||
            String(newPassword).length < 4
        ) {
            return res.status(400).json({
                success: false,
                message: "Provide current password and a new password of at least 4 characters"
            });
        }

        const students = readStudents();

        const index = students.findIndex(
            item => String(item.id) === String(req.user.id)
        );

        if (index < 0) {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        if (
            !students[index].password ||
            !(await bcrypt.compare(
                String(currentPassword),
                students[index].password
            ))
        ) {
            return res.status(401).json({
                success: false,
                message: "Current password is incorrect"
            });
        }

        students[index].password = await bcrypt.hash(
            String(newPassword),
            10
        );

        saveStudents(students);

        res.json({
            success: true,
            message: "Password changed successfully"
        });

    } catch (error) {
        console.error("Password update error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to change password"
        });
    }
});

// --------------------------------------------------
// ADMIN ANALYTICS - TOPPERS AND CRITICAL STUDENTS
// --------------------------------------------------

app.get("/api/analytics", authenticate, adminOnly, (req, res) => {
    const students = readStudents();

    const enriched = students.map(student => ({
        ...publicStudent(student)
    }));

    const departmentStats = DEPARTMENTS.map(department => {
        const list = enriched.filter(
            student => student.department === department
        );

        const average = list.length
            ? list.reduce(
                (sum, student) => sum + student.average,
                0
            ) / list.length
            : 0;

        return {
            department,
            studentCount: list.length,
            averageMarks: Number(average.toFixed(2))
        };
    });

    const toppers = [...enriched]
        .sort((a, b) => b.average - a.average)
        .slice(0, 5);

    const criticalStudents = enriched.filter(
        student => student.critical
    );

    const departmentToppers = DEPARTMENTS.map(department => {
        const topper = enriched
            .filter(student => student.department === department)
            .sort((a, b) => b.average - a.average)[0] || null;

        return {
            department,
            topper
        };
    });

    res.json({
        totalStudents: students.length,
        criticalCount: criticalStudents.length,
        departmentStats,
        toppers,
        criticalStudents,
        departmentToppers
    });
});

// --------------------------------------------------
// TEST ENVIRONMENT - NEWMAN REPORT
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
        return res.json(
            JSON.parse(fs.readFileSync(REPORT_FILE, "utf8"))
        );
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Unable to read test report"
        });
    }
});

// --------------------------------------------------
// API 404 AND FRONTEND FALLBACK
// --------------------------------------------------

app.use("/api", (req, res) => {
    res.status(404).json({
        success: false,
        message: "API endpoint not found"
    });
});

app.get("*", (req, res) => {
    res.sendFile(
        path.join(__dirname, "public", "index.html")
    );
});

// --------------------------------------------------
// START SERVER
// --------------------------------------------------

app.listen(PORT, "0.0.0.0", () => {
    console.log(
        `Student Management System running on ${PORT} (${ENVIRONMENT})`
    );
});


