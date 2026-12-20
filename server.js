
const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const { COURSES, USN_BRANCH, getSubjects } = require("./utils/courses");

const app = express();

const PORT = process.env.PORT || 3000;
const ENVIRONMENT = process.env.NODE_ENV || "development";
const JWT_SECRET = process.env.JWT_SECRET || "student-management-secret-key";

app.use(cors());
app.use(express.json({ limit: "1mb" }));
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

const departments = Object.keys(COURSES);

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";

function readStudents() {
    try {
        const data = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
}

function saveStudents(students) {
    const temporaryFile = DATA_FILE + ".tmp";
    fs.writeFileSync(
        temporaryFile,
        JSON.stringify(students, null, 2),
        "utf8"
    );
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

function findStudent(id) {
    return readStudents().find(student => student.id === id);
}

// --------------------------------------------------
// VALIDATION
// --------------------------------------------------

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
            if (
                data[field] === undefined ||
                data[field] === null ||
                data[field] === ""
            ) {
                errors.push(`${field} is required`);
            }
        });
    }

    if (
        data.name !== undefined &&
        (
            typeof data.name !== "string" ||
            data.name.trim().length < 2 ||
            data.name.trim().length > 60 ||
            !/^[a-zA-Z\s.'-]+$/.test(data.name.trim())
        )
    ) {
        errors.push("Name must contain 2 to 60 valid characters");
    }

    if (data.usn !== undefined) {
        const usn = String(data.usn).trim().toUpperCase();

        if (!/^[1-4]VV\d{2}(CS|EC|EE|CV|ME|AI)\d{3}$/.test(usn)) {
            errors.push("USN must follow the format 4VV24CS055");
        }
    }

    if (
        data.department !== undefined &&
        !departments.includes(data.department)
    ) {
        errors.push("Invalid department");
    }

    if (data.usn && data.department) {
        const usn = String(data.usn).trim().toUpperCase();
        const branchCode = usn.slice(5, 7);

        if (
            USN_BRANCH[data.department] &&
            USN_BRANCH[data.department] !== branchCode
        ) {
            errors.push("USN branch code does not match the selected department");
        }
    }

    if (
        data.phone !== undefined &&
        !/^[6-9]\d{9}$/.test(String(data.phone).trim())
    ) {
        errors.push("Phone number must be a valid 10-digit Indian mobile number");
    }

    if (data.email !== undefined && data.email !== "") {
        if (
            typeof data.email !== "string" ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)
        ) {
            errors.push("Enter a valid email address");
        }
    }

    if (data.dob !== undefined) {
        const date = new Date(`${data.dob}T00:00:00`);

        if (
            !/^\d{4}-\d{2}-\d{2}$/.test(data.dob) ||
            Number.isNaN(date.getTime()) ||
            date.toISOString().slice(0, 10) !== data.dob ||
            date > new Date()
        ) {
            errors.push("Enter a valid date of birth");
        } else {
            const year = date.getFullYear();

            if (year <= 2001 || year >= 2010) {
                errors.push("Date of birth must be after 2001 and before 2010");
            }
        }
    }

    if (data.subjects !== undefined) {
        if (!Array.isArray(data.subjects) || data.subjects.length !== 4) {
            errors.push("Exactly four subject marks are required");
        } else {
            data.subjects.forEach((subject, index) => {
                const marks =
                    typeof subject === "object" && subject !== null
                        ? Number(subject.marks)
                        : Number(subject);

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

    if (data.attendance !== undefined) {
        if (
            !Number.isInteger(Number(data.attendance)) ||
            Number(data.attendance) < 0 ||
            Number(data.attendance) > 50
        ) {
            errors.push("Attendance must be a whole number from 0 to 50");
        }
    }

    if (
        data.password !== undefined &&
        (
            typeof data.password !== "string" ||
            data.password.length < 4 ||
            data.password.length > 72
        )
    ) {
        errors.push("Password must contain 4 to 72 characters");
    }

    return errors;
}

// --------------------------------------------------
// SUBJECT ASSIGNMENT
// --------------------------------------------------

function assignBranchSubjects(department, submittedSubjects) {
    const subjectNames = getSubjects(department);

    return subjectNames.map((name, index) => {
        const submitted = submittedSubjects[index];

        const marks =
            typeof submitted === "object" && submitted !== null
                ? Number(submitted.marks)
                : Number(submitted);

        return {
            name,
            marks
        };
    });
}

// --------------------------------------------------
// PERFORMANCE ANALYSIS
// --------------------------------------------------

function calculateDetails(student) {
    const subjects = student.subjects || [];

    const total = subjects.reduce(
        (sum, subject) => sum + Number(subject.marks || 0),
        0
    );

    const average = subjects.length
        ? total / subjects.length
        : 0;

    const attendancePercentage =
        (Number(student.attendance || 0) / 50) * 100;

    const reasons = [];

    if (attendancePercentage < 75) {
        reasons.push("Low attendance");
    }

    if (subjects.some(subject => Number(subject.marks) < 35)) {
        reasons.push("One or more subjects below 35 marks");
    }

    if (average < 40) {
        reasons.push("Average marks below 40");
    }

    const strengths = subjects
        .filter(subject => Number(subject.marks) >= 75)
        .map(subject => subject.name);

    const weakSubjects = subjects
        .filter(subject => Number(subject.marks) < 40)
        .map(subject => subject.name);

    let performanceLevel = "Average";

    if (average >= 85) {
        performanceLevel = "Excellent";
    } else if (average >= 70) {
        performanceLevel = "Very Good";
    } else if (average >= 55) {
        performanceLevel = "Good";
    } else if (average < 40) {
        performanceLevel = "Needs Improvement";
    }

    const suggestions = [];

    if (weakSubjects.length) {
        suggestions.push(
            "Give additional attention to: " + weakSubjects.join(", ")
        );
    }

    if (attendancePercentage < 75) {
        suggestions.push("Improve class attendance.");
    }

    if (average < 40) {
        suggestions.push("Follow a regular study timetable and seek academic guidance.");
    }

    if (!suggestions.length) {
        suggestions.push("Maintain consistent academic performance.");
    }

    return {
        totalMarks: total,
        maximumMarks: subjects.length * 100,
        average: Number(average.toFixed(2)),
        attendancePercentage: Number(attendancePercentage.toFixed(2)),
        critical: reasons.length > 0,
        criticalReasons: reasons,
        strengths,
        weakSubjects,
        performanceLevel,
        suggestions
    };
}

function publicStudent(student) {
    if (!student) return null;

    const { password, ...safeStudent } = student;

    return {
        ...safeStudent,
        ...calculateDetails(student)
    };
}

function createIndividualReport(student) {
    const details = calculateDetails(student);

    return {
        generatedAt: new Date().toISOString(),
        student: {
            id: student.id,
            name: student.name,
            usn: student.usn,
            department: student.department,
            dob: student.dob,
            phone: student.phone,
            email: student.email || "",
            address: student.address || ""
        },
        subjects: student.subjects,
        totalMarks: details.totalMarks,
        maximumMarks: details.maximumMarks,
        average: details.average,
        attendance: student.attendance,
        attendancePercentage: details.attendancePercentage,
        performanceLevel: details.performanceLevel,
        strengths: details.strengths,
        weakSubjects: details.weakSubjects,
        critical: details.critical,
        criticalReasons: details.criticalReasons,
        suggestions: details.suggestions
    };
}

// --------------------------------------------------
// SIMPLE PDF GENERATOR
// --------------------------------------------------

function pdfEscape(value) {
    return String(value ?? "")
        .replace(/[^\x20-\x7E]/g, " ")
        .replace(/\\/g, "\\\\")
        .replace(/\(/g, "\\(")
        .replace(/\)/g, "\\)");
}

function createPdf(lines) {
    const commands = [
        "BT",
        "/F1 16 Tf",
        "50 790 Td",
        `(${pdfEscape(lines[0])}) Tj`,
        "/F1 10 Tf"
    ];

    for (let i = 1; i < lines.length; i++) {
        commands.push("0 -22 Td");
        commands.push(`(${pdfEscape(lines[i])}) Tj`);
    }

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

    pdf += `xref\n0 ${objects.length + 1}\n`;
    pdf += "0000000000 65535 f \n";

    for (let i = 1; i < offsets.length; i++) {
        pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
    }

    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\n`;
    pdf += `startxref\n${xrefOffset}\n%%EOF`;

    return Buffer.from(pdf, "utf8");
}

function reportLines(report) {
    const lines = [
        "STUDENT ACADEMIC PERFORMANCE REPORT",
        `Generated: ${report.generatedAt}`,
        `Name: ${report.student.name}`,
        `USN: ${report.student.usn}`,
        `Department: ${report.student.department}`,
        `Date of Birth: ${report.student.dob}`,
        `Phone: ${report.student.phone}`,
        `Email: ${report.student.email || "-"}`,
        "----------------------------------------",
        "SUBJECT-WISE MARKS"
    ];

    report.subjects.forEach(subject => {
        lines.push(`${subject.name}: ${subject.marks}/100`);
    });

    lines.push("----------------------------------------");
    lines.push(`Total Marks: ${report.totalMarks}/${report.maximumMarks}`);
    lines.push(`Average: ${report.average}%`);
    lines.push(`Performance: ${report.performanceLevel}`);
    lines.push(`Attendance: ${report.attendance}/50`);
    lines.push(`Attendance Percentage: ${report.attendancePercentage}%`);
    lines.push(`Critical Status: ${report.critical ? "YES" : "NO"}`);
    lines.push(
        `Critical Reasons: ${report.criticalReasons.join(", ") || "None"}`
    );
    lines.push(`Strengths: ${report.strengths.join(", ") || "Not identified"}`);
    lines.push(`Weak Subjects: ${report.weakSubjects.join(", ") || "None"}`);
    lines.push("IMPROVEMENT SUGGESTIONS");

    report.suggestions.forEach(suggestion => lines.push(suggestion));

    lines.push("----------------------------------------");
    lines.push("Student Data Management System");

    return lines;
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

        if (role === "student") {
            const students = readStudents();

            const student = students.find(
                item =>
                    String(item.usn).toLowerCase() ===
                    String(username).toLowerCase()
            );

            if (!student) {
                return res.status(401).json({
                    success: false,
                    message: "Student not found"
                });
            }

            const valid = await bcrypt.compare(
                password,
                student.password
            );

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
        console.error("Login error:", error);

        res.status(500).json({
            success: false,
            message: "Login failed"
        });
    }
});

// --------------------------------------------------
// ADMIN: STUDENT MANAGEMENT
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
        const term = String(search).toLowerCase();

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

        const usn = req.body.usn.trim().toUpperCase();

        if (students.some(student => student.usn.toUpperCase() === usn)) {
            return res.status(409).json({
                success: false,
                message: "USN already exists"
            });
        }

        const passwordHash = await bcrypt.hash(
            req.body.password || "1234",
            10
        );

        const student = {
            id: Date.now().toString(),
            name: req.body.name.trim(),
            usn,
            department: req.body.department,
            phone: String(req.body.phone).trim(),
            dob: req.body.dob,
            email: req.body.email || "",
            address: req.body.address || "",
            subjects: assignBranchSubjects(
                req.body.department,
                req.body.subjects
            ),
            attendance: Number(req.body.attendance),
            password: passwordHash,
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
        console.error("Add student error:", error);

        res.status(500).json({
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
    try {
        const students = readStudents();

        const index = students.findIndex(
            student => student.id === req.params.id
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

        updated.usn = updated.usn.trim().toUpperCase();

        if (
            students.some((student, i) =>
                i !== index &&
                student.usn.toUpperCase() === updated.usn
            )
        ) {
            return res.status(409).json({
                success: false,
                message: "USN already exists"
            });
        }

        if (updates.department !== undefined || updates.subjects !== undefined) {
            updated.subjects = assignBranchSubjects(
                updated.department,
                updated.subjects
            );
        }

        students[index] = updated;
        saveStudents(students);

        res.json({
            success: true,
            message: "Student updated successfully",
            student: publicStudent(updated)
        });

    } catch (error) {
        console.error("Update student error:", error);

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
// INDIVIDUAL STUDENT REPORT
// --------------------------------------------------

app.get(
    "/api/students/:id/report",
    authenticate,
    adminOnly,
    (req, res) => {
        const student = findStudent(req.params.id);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        res.json({
            success: true,
            report: createIndividualReport(student)
        });
    }
);

app.get(
    "/api/students/:id/report/pdf",
    authenticate,
    adminOnly,
    (req, res) => {
        const student = findStudent(req.params.id);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        const report = createIndividualReport(student);
        const pdf = createPdf(reportLines(report));

        const filename =
            `Student_Report_${student.usn.replace(/[^a-zA-Z0-9]/g, "_")}.pdf`;

        res.setHeader("Content-Type", "application/pdf");
        res.setHeader(
            "Content-Disposition",
            `attachment; filename="${filename}"`
        );

        res.send(pdf);
    }
);

app.get(
    "/api/students/:id/report/whatsapp",
    authenticate,
    adminOnly,
    (req, res) => {
        const student = findStudent(req.params.id);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        const report = createIndividualReport(student);

        const message = [
            "Student Academic Performance Report",
            `Name: ${student.name}`,
            `USN: ${student.usn}`,
            `Department: ${student.department}`,
            `Total Marks: ${report.totalMarks}/${report.maximumMarks}`,
            `Average: ${report.average}%`,
            `Performance: ${report.performanceLevel}`,
            `Attendance: ${student.attendance}/50 (${report.attendancePercentage}%)`,
            `Critical Status: ${report.critical ? "Yes" : "No"}`,
            `Critical Reasons: ${report.criticalReasons.join(", ") || "None"}`,
            `Weak Subjects: ${report.weakSubjects.join(", ") || "None"}`,
            `Suggestions: ${report.suggestions.join(" ")}`,
            "",
            "Generated by Student Data Management System"
        ].join("\n");

        const phone = String(student.phone || "").replace(/\D/g, "");

        const whatsappUrl = phone
            ? `https://wa.me/91${phone}?text=${encodeURIComponent(message)}`
            : `https://wa.me/?text=${encodeURIComponent(message)}`;

        res.json({
            success: true,
            message: "WhatsApp report link created",
            whatsappUrl
        });
    }
);

// --------------------------------------------------
// STUDENT SELF-SERVICE
// --------------------------------------------------

app.get(
    "/api/student/profile",
    authenticate,
    studentOnly,
    (req, res) => {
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
    }
);

app.put(
    "/api/student/profile",
    authenticate,
    studentOnly,
    (req, res) => {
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
            !/^[6-9]\d{9}$/.test(String(updates.phone))
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid phone number"
            });
        }

        if (
            updates.email !== undefined &&
            updates.email !== "" &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updates.email)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid email address"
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
    }
);

app.put(
    "/api/student/change-password",
    authenticate,
    studentOnly,
    async (req, res) => {
        const { currentPassword, newPassword } = req.body;

        if (
            !currentPassword ||
            !newPassword ||
            newPassword.length < 4 ||
            newPassword.length > 72
        ) {
            return res.status(400).json({
                success: false,
                message: "New password must contain 4 to 72 characters"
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
    }
);

// --------------------------------------------------
// ADMIN ANALYTICS: TOPPERS AND CRITICAL STUDENTS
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

        const criticalCount = list.filter(
            student => student.critical
        ).length;

        return {
            department,
            studentCount: list.length,
            averageMarks: Number(average.toFixed(2)),
            criticalCount
        };
    });

    const toppers = [...enriched]
        .sort((a, b) => b.average - a.average)
        .slice(0, 5)
        .map(publicStudent);

    const departmentToppers = departments.map(department => {
        const list = enriched
            .filter(student => student.department === department)
            .sort((a, b) => b.average - a.average);

        return {
            department,
            topper: list.length ? publicStudent(list[0]) : null
        };
    });

    const criticalStudents = enriched
        .filter(student => student.critical)
        .sort((a, b) => a.average - b.average)
        .map(publicStudent);

    return res.json({
        totalStudents: students.length,
        criticalCount: criticalStudents.length,
        departmentStats,
        toppers,
        departmentToppers,
        criticalStudents
    });
});

// --------------------------------------------------
// TEST REPORT: TEST ENVIRONMENT ONLY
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
