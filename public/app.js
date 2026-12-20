
const API = window.location.origin + "/api";

let token = "";
let currentUser = null;
let currentStudents = [];
let editingStudentId = null;

const BRANCH_SUBJECTS = {
    CSE: ["Python Programming", "Database Management Systems", "Computer Networks", "Operating Systems"],
    ECE: ["Digital Electronics", "Signals and Systems", "Analog Electronics", "Communication Systems"],
    EEE: ["Electrical Machines", "Power Systems", "Control Systems", "Power Electronics"],
    CV: ["Structural Engineering", "Geotechnical Engineering", "Transportation Engineering", "Environmental Engineering"],
    MECH: ["Engineering Thermodynamics", "Fluid Mechanics", "Manufacturing Technology", "Machine Design"],
    AIML: ["Python Programming", "Data Structures", "Artificial Intelligence", "Machine Learning"]
};

function getBranchSubjects(branch) {
    return BRANCH_SUBJECTS[branch] || [];
}

const $ = id => document.getElementById(id);

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

async function apiRequest(endpoint, options = {}) {
    const headers = {
        "Content-Type": "application/json",
        ...(options.headers || {})
    };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(API + endpoint, {
        ...options,
        headers
    });

    let data = {};

    try {
        data = await response.json();
    } catch {
        data = {};
    }

    if (!response.ok) {
        const error = new Error(
            data.message ||
            (data.errors && data.errors.join(", ")) ||
            `Request failed: ${response.status}`
        );

        error.status = response.status;
        throw error;
    }

    return data;
}

function showMessage(elementId, message, success = false) {
    const element = $(elementId);
    if (!element) return;

    element.textContent = message;
    element.className = success
        ? "message-text success-message"
        : "message-text error-message";
}

function hideAllEnvironmentSections() {
    ["devSection", "testSection", "prodSection"].forEach(id => {
        $(id).classList.add("hidden");
    });
}

function hideDashboards() {
    $("adminDashboard").classList.add("hidden");
    $("studentDashboard").classList.add("hidden");
    $("logoutButton").classList.add("hidden");
}

function setEnvironment(name) {
    hideAllEnvironmentSections();
    hideDashboards();

    const badge = $("environmentBadge");

    if (name === "development") {
        badge.textContent = "DEVELOPMENT";
        $("pageHeading").textContent = "Development Preview";
        $("pageDescription").textContent =
            "Preview the latest Student Management System interfaces.";

        $("devSection").classList.remove("hidden");
    }

    else if (name === "test") {
        badge.textContent = "TESTING";
        $("pageHeading").textContent = "Automated Testing";
        $("pageDescription").textContent =
            "Monitor API testing and validation results.";

        $("testSection").classList.remove("hidden");
        loadTestResults();
    }

    else {
        badge.textContent = "PRODUCTION";
        $("pageHeading").textContent = "Student Academic Portal";
        $("pageDescription").textContent =
            "Access the Student Management System.";

        $("prodSection").classList.remove("hidden");
    }
}

// --------------------------------------------------
// DEVELOPMENT PREVIEW
// --------------------------------------------------

function openPreview(type) {
    $("previewContent").classList.remove("hidden");

    if (type === "student") {
        $("previewTitle").textContent = "Student Interface Preview";
        $("previewSubtitle").textContent =
            "Preview of the student academic dashboard.";

        $("previewBody").innerHTML = `
            <div class="dashboard-cards">
                <div class="dashboard-card">
                    <span>Student Name</span>
                    <h2>Rahul Kumar</h2>
                </div>
                <div class="dashboard-card">
                    <span>Department</span>
                    <h2>CSE</h2>
                </div>
                <div class="dashboard-card">
                    <span>USN</span>
                    <h2>4VV24CS001</h2>
                </div>
            </div>

            <div class="content-panel">
                <h3>Academic Performance Preview</h3>
                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Subject</th>
                                <th>Marks</th>
                                <th>Maximum Marks</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr><td>Python</td><td>85</td><td>100</td></tr>
                            <tr><td>DBMS</td><td>78</td><td>100</td></tr>
                            <tr><td>Computer Networks</td><td>82</td><td>100</td></tr>
                            <tr><td>Operating Systems</td><td>88</td><td>100</td></tr>
                        </tbody>
                    </table>
                </div>
            </div>

            <div class="content-panel">
                <h3>Attendance Preview</h3>
                <div class="profile-grid">
                    <div class="profile-item">
                        <span>Classes Attended</span>
                        <strong>45 / 50</strong>
                    </div>
                    <div class="profile-item">
                        <span>Attendance Percentage</span>
                        <strong class="attendance-highlight">90%</strong>
                    </div>
                </div>
            </div>

            <div class="preview-notice">
                This is a static development preview. No real student data
                is accessed or modified.
            </div>
        `;
    }

    else {
        $("previewTitle").textContent = "Admin Interface Preview";
        $("previewSubtitle").textContent =
            "Preview of the student administration dashboard.";

        $("previewBody").innerHTML = `
            <div class="dashboard-cards">
                <div class="dashboard-card">
                    <span>Total Students</span>
                    <h2>120</h2>
                </div>
                <div class="dashboard-card">
                    <span>Critical Students</span>
                    <h2>15</h2>
                </div>
                <div class="dashboard-card">
                    <span>Departments</span>
                    <h2>6</h2>
                </div>
            </div>

            <div class="content-panel">
                <h3>Student Records Preview</h3>
                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>USN</th>
                                <th>Department</th>
                                <th>Average Marks</th>
                                <th>Attendance</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td>Rahul Kumar</td>
                                <td>4VV24CS001</td>
                                <td>CSE</td>
                                <td>83.25</td>
                                <td>90%</td>
                            </tr>
                            <tr>
                                <td>Ananya Sharma</td>
                                <td>4VV24CS002</td>
                                <td>CSE</td>
                                <td>91.75</td>
                                <td>96%</td>
                            </tr>
                            <tr>
                                <td>Kiran Raj</td>
                                <td>4VV24EC003</td>
                                <td>ECE</td>
                                <td>73.75</td>
                                <td>80%</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            <div class="content-panel">
                <h3>Available Administration Features</h3>
                <div class="feature-list">
                    <div>✓ Add and manage student records</div>
                    <div>✓ Edit and delete student information</div>
                    <div>✓ Search students by name and USN</div>
                    <div>✓ Filter records by department</div>
                    <div>✓ Identify critical students</div>
                    <div>✓ View top performers and analytics</div>
                </div>
            </div>

            <div class="preview-notice">
                This is a static development preview. No login or actual
                database operations are available.
            </div>
        `;
    }

    $("previewContent").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

// --------------------------------------------------
// TEST DASHBOARD
// --------------------------------------------------

async function loadTestResults() {
    try {
        const report = await apiRequest("/test-report");

        const tests = report.tests || [];

        const total = Number(report.total ?? tests.length);
        const passed = Number(
            report.passed ??
            tests.filter(test => test.status === "PASS" ||
                test.status === "passed").length
        );
        const failed = Number(
            report.failed ??
            tests.filter(test => test.status === "FAIL" ||
                test.status === "failed").length
        );

        const completed = passed + failed;
        const rate = total ? ((passed / total) * 100).toFixed(1) : "0";

        $("totalTests").textContent = total;
        $("passedTests").textContent = passed;
        $("failedTests").textContent = failed;
        $("successRate").textContent = rate + "%";

        $("progressText").textContent = `${completed} / ${total} completed`;

        $("testProgressBar").style.width =
            (total ? Math.min((completed / total) * 100, 100) : 0) + "%";

        const tbody = $("testResultsBody");
        tbody.innerHTML = "";

        if (!tests.length) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-message">
                        No test results available. Run the Newman test collection.
                    </td>
                </tr>
            `;
        }

        tests.forEach((test, index) => {
            const status = String(test.status || "PENDING").toUpperCase();
            const isPass = status === "PASS" || status === "PASSED";

            const row = document.createElement("tr");

            const values = [
                test.number ?? index + 1,
                test.name ?? test.title ?? "Unnamed test",
                test.endpoint ?? test.url ?? "-",
                test.expected ?? "-",
                test.actual ?? "-",
                status
            ];

            values.forEach((value, cellIndex) => {
                const cell = document.createElement("td");

                if (cellIndex === 5) {
                    const badge = document.createElement("span");
                    badge.className = `test-status ${isPass ? "pass" : "fail"}`;
                    badge.textContent = status;
                    cell.appendChild(badge);
                } else {
                    cell.textContent = String(value);
                }

                row.appendChild(cell);
            });

            tbody.appendChild(row);
        });

        $("testReportMessage").textContent =
            report.generatedAt
                ? "Last report generated: " + new Date(report.generatedAt).toLocaleString()
                : "Latest available automated test report.";

    } catch (error) {
        $("testReportMessage").textContent =
            "Unable to load test results: " + error.message;
    }
}

// --------------------------------------------------
// PRODUCTION LOGIN
// --------------------------------------------------

$("loginForm").addEventListener("submit", async event => {
    event.preventDefault();

    const role = $("loginRole").value;
    const username = $("loginUsername").value.trim();
    const password = $("loginPassword").value;

    try {
        const result = await apiRequest("/auth/login", {
            method: "POST",
            body: JSON.stringify({
                username,
                password,
                role
            })
        });

        token = result.token;
        currentUser = result.user;

        $("loginForm").reset();
        $("loginMessage").textContent = "";

        $("loginForm").parentElement.classList.add("hidden");
        $("logoutButton").classList.remove("hidden");

        if (role === "admin") {
            $("adminDashboard").classList.remove("hidden");
            await loadAdminDashboard();
        } else {
            $("studentDashboard").classList.remove("hidden");
            await loadStudentDashboard();
        }

    } catch (error) {
        showMessage("loginMessage", error.message);
    }
});

// --------------------------------------------------
// LOGOUT
// --------------------------------------------------

$("logoutButton").addEventListener("click", () => {
    token = "";
    currentUser = null;
    currentStudents = [];
    editingStudentId = null;

    hideDashboards();

    $("loginForm").parentElement.classList.remove("hidden");
    $("adminContent").innerHTML = "";
    $("studentContent").innerHTML = "";
    $("loginMessage").textContent = "";
});

// --------------------------------------------------
// ADMIN DASHBOARD
// --------------------------------------------------

async function loadAdminDashboard() {
    const students = await apiRequest("/students");
    currentStudents = students;

    const analytics = await apiRequest("/analytics");

    $("adminTotalStudents").textContent = analytics.totalStudents;
    $("adminCriticalStudents").textContent = analytics.criticalCount;

    showStudentList();
}

function showAddStudentForm(student = null) {
    editingStudentId = student ? student.id : null;

    const selectedBranch = student?.department || "CSE";
    const subjectNames = getBranchSubjects(selectedBranch);
    const subjects = student?.subjects || subjectNames.map(name => ({ name, marks: 0 }));

    $("adminContent").innerHTML = `
        <div class="content-panel">
            <h3>${student ? "Edit Student" : "Add New Student"}</h3>

            <form id="studentForm">
                <div class="form-grid">

                    <div>
                        <label>Student Name</label>
                        <input id="studentName" required
                            value="${escapeHTML(student?.name || "")}">
                    </div>

                    <div>
                        <label>USN</label>
                        <input id="studentUSN" maxlength="10" required
                            value="${escapeHTML(student?.usn || "")}">
                    </div>

                    <div>
                        <label>Department</label>
                        <select id="studentDepartment" required>
                            ${["CSE", "ECE", "EEE", "CV", "MECH", "AIML"].map(d =>
                                `<option value="${d}" ${student?.department === d ? "selected" : ""}>${d}</option>`
                            ).join("")}
                        </select>
                    </div>

                    <div>
                        <label>Phone Number</label>
                        <input id="studentPhone" maxlength="10" required
                            value="${escapeHTML(student?.phone || "")}">
                    </div>

                    <div>
                        <label>Date of Birth</label>
                        <input id="studentDOB" type="date" required
                            value="${escapeHTML(student?.dob || "")}">
                    </div>

                    <div>
                        <label>Email</label>
                        <input id="studentEmail" type="email"
                            value="${escapeHTML(student?.email || "")}">
                    </div>

                    <div>
                        <label>Address</label>
                        <input id="studentAddress"
                            value="${escapeHTML(student?.address || "")}">
                    </div>

                    <div>
                        <label>Attendance (out of 50)</label>
                        <input id="studentAttendance" type="number"
                            min="0" max="50" required
                            value="${student?.attendance ?? 0}">
                    </div>

                </div>

                <h3 style="margin-top:25px">Branch Subjects and Marks</h3>
                <p class="message-text">Subject names are assigned automatically from the selected department. Enter marks only.</p>
                <div class="form-grid" id="subjectMarksContainer">
                    ${subjectNames.map((subjectName, index) => `
                        <div>
                            <label>${escapeHTML(subjectName)}</label>
                            <input id="subjectMarks${index}" type="number"
                                min="0" max="100" step="1" required
                                value="${Number(subjects[index]?.marks ?? 0)}">
                        </div>
                    `).join("")}
                </div>

                ${student ? "" : `
                    <p class="message-text">
                        Default student password: 1234
                    </p>
                `}

                <div class="form-actions">
                    <button class="primary-button" type="submit">
                        ${student ? "Update Student" : "Add Student"}
                    </button>
                    <button class="secondary-button" type="button"
                        id="cancelStudentForm">
                        Cancel
                    </button>
                </div>

                <p id="studentFormMessage" class="message-text"></p>
            </form>
        </div>
    `;

    $("studentForm").addEventListener("submit", saveStudent);
    $("cancelStudentForm").addEventListener("click", showStudentList);
    $("studentDepartment").addEventListener("change", () => {
        const names = getBranchSubjects($("studentDepartment").value);
        const previousMarks = [0, 1, 2, 3].map(index => Number($("subjectMarks" + index)?.value || 0));
        $("subjectMarksContainer").innerHTML = names.map((name, index) => `
            <div>
                <label>${escapeHTML(name)}</label>
                <input id="subjectMarks${index}" type="number" min="0" max="100" step="1" required value="${previousMarks[index]}">
            </div>
        `).join("");
    });
}

async function saveStudent(event) {
    event.preventDefault();

    const subjectNames = getBranchSubjects($("studentDepartment").value);
    const subjects = subjectNames.map((name, index) => ({
        name,
        marks: Number($(`subjectMarks${index}`).value)
    }));

    const student = {
        name: $("studentName").value.trim(),
        usn: $("studentUSN").value.trim().toUpperCase(),
        department: $("studentDepartment").value,
        phone: $("studentPhone").value.trim(),
        dob: $("studentDOB").value,
        email: $("studentEmail").value.trim(),
        address: $("studentAddress").value.trim(),
        attendance: Number($("studentAttendance").value),
        subjects
    };

    try {
        if (editingStudentId) {
            await apiRequest(`/students/${editingStudentId}`, {
                method: "PUT",
                body: JSON.stringify(student)
            });
        } else {
            await apiRequest("/students", {
                method: "POST",
                body: JSON.stringify(student)
            });
        }

        editingStudentId = null;
        await loadAdminDashboard();

    } catch (error) {
        showMessage("studentFormMessage", error.message);
    }
}

async function showStudentList() {
    $("adminContent").innerHTML = `
        <div class="content-panel">
            <div class="section-heading">
                <div>
                    <h3>Student Records</h3>
                    <p>Search and manage student information.</p>
                </div>
                <button class="primary-button" id="addStudentFromList">
                    Add Student
                </button>
            </div>

            <div class="form-grid">
                <div>
                    <label>Search Name / USN</label>
                    <input id="studentSearch" placeholder="Enter name or USN">
                </div>
                <div>
                    <label>Department Filter</label>
                    <select id="departmentFilter">
                        <option value="">All Departments</option>
                        ${["CSE", "ECE", "EEE", "CV", "MECH", "AIML"].map(d =>
                            `<option value="${d}">${d}</option>`
                        ).join("")}
                    </select>
                </div>
            </div>

            <div class="table-container" style="margin-top:22px">
                <table>
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>USN</th>
                            <th>Department</th>
                            <th>Average</th>
                            <th>Attendance</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody id="studentTableBody"></tbody>
                </table>
            </div>
        </div>
    `;

    $("addStudentFromList").addEventListener("click", () => {
        showAddStudentForm();
    });

    $("studentSearch").addEventListener("input", filterStudentList);
    $("departmentFilter").addEventListener("change", filterStudentList);

    await filterStudentList();
}

async function filterStudentList() {
    try {
        const search = $("studentSearch").value.trim();
        const department = $("departmentFilter").value;

        const params = new URLSearchParams();

        if (search) params.set("search", search);
        if (department) params.set("department", department);

        const students = await apiRequest("/students?" + params.toString());

        currentStudents = students;

        const tbody = $("studentTableBody");
        tbody.innerHTML = "";

        if (!students.length) {
            tbody.innerHTML = `
                <tr><td colspan="7" class="empty-message">
                    No students found.
                </td></tr>
            `;
            return;
        }

        students.forEach(student => {
            const row = document.createElement("tr");

            const cells = [
                student.name,
                student.usn,
                student.department,
                student.average,
                `${student.attendance}/50 (${student.attendancePercentage}%)`,
                student.critical ? "Critical" : "Normal"
            ];

            cells.forEach((value, index) => {
                const cell = document.createElement("td");
                cell.textContent = value;

                if (index === 5 && student.critical) {
                    cell.className = "critical-highlight";
                }

                row.appendChild(cell);
            });

            const actionCell = document.createElement("td");

            const editButton = document.createElement("button");
            editButton.className = "action-button edit-button";
            editButton.textContent = "Edit";
            editButton.addEventListener("click", () => {
                showAddStudentForm(student);
            });

            const reportButton = document.createElement("button");
            reportButton.className = "action-button";
            reportButton.textContent = "Report";
            reportButton.addEventListener("click", () => showIndividualReport(student.id));

            const deleteButton = document.createElement("button");
            deleteButton.className = "action-button delete-button";
            deleteButton.textContent = "Delete";
            deleteButton.addEventListener("click", () => {
                deleteStudent(student.id);
            });

            actionCell.append(editButton, reportButton, deleteButton);
            row.appendChild(actionCell);

            tbody.appendChild(row);
        });

    } catch (error) {
        $("studentTableBody").innerHTML = `
            <tr><td colspan="7">${escapeHTML(error.message)}</td></tr>
        `;
    }
}

async function showIndividualReport(id) {
    try {
        const result = await apiRequest(`/students/${id}/report`);
        const report = result.report;
        const student = report.student;

        $("adminContent").innerHTML = `
            <div class="content-panel">
                <div class="section-heading">
                    <div>
                        <h3>Individual Student Performance Report</h3>
                        <p>${escapeHTML(student.name)} | ${escapeHTML(student.usn)} | ${escapeHTML(student.department)}</p>
                    </div>
                    <button class="secondary-button" id="backToStudentList">Back to Students</button>
                </div>
                <div class="dashboard-cards">
                    <div class="dashboard-card"><span>Total Marks</span><h2>${report.totalMarks}/${report.maximumMarks}</h2></div>
                    <div class="dashboard-card"><span>Average</span><h2>${report.average}%</h2></div>
                    <div class="dashboard-card"><span>Attendance</span><h2>${report.attendancePercentage}%</h2></div>
                    <div class="dashboard-card"><span>Performance</span><h2>${escapeHTML(report.performanceLevel)}</h2></div>
                </div>
                <h3>Subject-wise Analysis</h3>
                <div class="table-container"><table><thead><tr><th>Subject</th><th>Marks</th><th>Performance</th></tr></thead><tbody>
                    ${report.subjects.map(subject => `<tr><td>${escapeHTML(subject.name)}</td><td>${subject.marks}/100</td><td>${subject.marks >= 75 ? "Strong" : subject.marks < 40 ? "Needs Improvement" : "Satisfactory"}</td></tr>`).join("")}
                </tbody></table></div>
                <div class="profile-grid" style="margin-top:18px">
                    <div class="profile-item"><span>Strengths</span><strong>${escapeHTML(report.strengths.join(", ") || "Not identified")}</strong></div>
                    <div class="profile-item"><span>Weak Subjects</span><strong>${escapeHTML(report.weakSubjects.join(", ") || "None")}</strong></div>
                    <div class="profile-item"><span>Critical Status</span><strong class="${report.critical ? "critical-highlight" : "attendance-highlight"}">${report.critical ? "Needs Attention" : "Normal"}</strong></div>
                    <div class="profile-item"><span>Critical Reasons</span><strong>${escapeHTML(report.criticalReasons.join(", ") || "None")}</strong></div>
                </div>
                <h3 style="margin-top:20px">Improvement Suggestions</h3>
                <ul>${report.suggestions.map(item => `<li>${escapeHTML(item)}</li>`).join("")}</ul>
                <div class="form-actions">
                    <button class="primary-button" id="downloadStudentReport">Download PDF Report</button>
                    <button class="secondary-button" id="shareStudentReport">Share via WhatsApp</button>
                </div>
                <p id="reportActionMessage" class="message-text"></p>
            </div>
        `;

        $("backToStudentList").addEventListener("click", showStudentList);
        $("downloadStudentReport").addEventListener("click", async () => {
            try {
                const response = await fetch(API + `/students/${id}/report/pdf`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                if (!response.ok) throw new Error("Unable to generate PDF report");
                const blob = await response.blob();
                const url = URL.createObjectURL(blob);
                const link = document.createElement("a");
                link.href = url;
                link.download = `Student_Report_${student.usn}.pdf`;
                document.body.appendChild(link);
                link.click();
                link.remove();
                URL.revokeObjectURL(url);
                showMessage("reportActionMessage", "PDF report downloaded.", true);
            } catch (error) {
                showMessage("reportActionMessage", error.message);
            }
        });
        $("shareStudentReport").addEventListener("click", async () => {
            try {
                const result = await apiRequest(`/students/${id}/report/whatsapp`);
                window.open(result.whatsappUrl, "_blank", "noopener,noreferrer");
                showMessage("reportActionMessage", "WhatsApp opened with the report summary. Review and press Send.", true);
            } catch (error) {
                showMessage("reportActionMessage", error.message);
            }
        });
    } catch (error) {
        $("adminContent").innerHTML = `<p class="message-text">${escapeHTML(error.message)}</p>`;
    }
}

async function deleteStudent(id) {
    if (!confirm("Are you sure you want to delete this student?")) {
        return;
    }

    try {
        await apiRequest(`/students/${id}`, {
            method: "DELETE"
        });

        await loadAdminDashboard();

    } catch (error) {
        alert(error.message);
    }
}

async function showAnalytics() {
    try {
        const analytics = await apiRequest("/analytics");

        $("adminContent").innerHTML = `
            <div class="content-panel">
                <h3>Department-wise Performance</h3>

                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Department</th>
                                <th>Students</th>
                                <th>Average Marks</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${analytics.departmentStats.map(item => `
                                <tr>
                                    <td>${escapeHTML(item.department)}</td>
                                    <td>${item.studentCount}</td>
                                    <td>${item.averageMarks}</td>
                                </tr>
                            `).join("")}
                        </tbody>
                    </table>
                </div>
            </div>

            <div class="content-panel">
                <h3>Top Performers - Overall</h3>
                ${createAnalyticsTable(analytics.toppers)}
            </div>

            <div class="content-panel">
                <h3>Branch-wise Toppers</h3>
                <div class="table-container"><table><thead><tr><th>Department</th><th>Topper</th><th>USN</th><th>Average</th></tr></thead><tbody>
                    ${(analytics.departmentToppers || []).map(item => `<tr><td>${escapeHTML(item.department)}</td><td>${item.topper ? escapeHTML(item.topper.name) : "No students"}</td><td>${item.topper ? escapeHTML(item.topper.usn) : "-"}</td><td>${item.topper ? item.topper.average + "%" : "-"}</td></tr>`).join("")}
                </tbody></table></div>
            </div>

            <div class="content-panel">
                <h3>Critical Students</h3>
                ${createAnalyticsTable(analytics.criticalStudents)}
            </div>
        `;

    } catch (error) {
        $("adminContent").innerHTML =
            `<p class="message-text">${escapeHTML(error.message)}</p>`;
    }
}

function createAnalyticsTable(students) {
    if (!students.length) {
        return "<p>No records available.</p>";
    }

    return `
        <div class="table-container">
            <table>
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>USN</th>
                        <th>Department</th>
                        <th>Average</th>
                        <th>Attendance</th>
                        <th>Reason</th>
                    </tr>
                </thead>
                <tbody>
                    ${students.map(student => `
                        <tr>
                            <td>${escapeHTML(student.name)}</td>
                            <td>${escapeHTML(student.usn)}</td>
                            <td>${escapeHTML(student.department)}</td>
                            <td>${student.average}</td>
                            <td>${student.attendance}/50</td>
                            <td>${escapeHTML((student.criticalReasons || []).join(", ") || "Top performer")}</td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
    `;
}

// --------------------------------------------------
// STUDENT DASHBOARD
// --------------------------------------------------

async function loadStudentDashboard() {
    const result = await apiRequest("/student/profile");
    const student = result.student;

    $("studentWelcome").textContent =
        `Welcome, ${student.name}`;

    $("studentContent").innerHTML = `
        <div class="content-panel">
            <h3>Personal Information</h3>

            <div class="profile-grid">
                <div class="profile-item">
                    <span>Student Name</span>
                    <strong>${escapeHTML(student.name)}</strong>
                </div>
                <div class="profile-item">
                    <span>USN</span>
                    <strong>${escapeHTML(student.usn)}</strong>
                </div>
                <div class="profile-item">
                    <span>Department</span>
                    <strong>${escapeHTML(student.department)}</strong>
                </div>
                <div class="profile-item">
                    <span>Date of Birth</span>
                    <strong>${escapeHTML(student.dob)}</strong>
                </div>
                <div class="profile-item">
                    <span>Phone</span>
                    <strong>${escapeHTML(student.phone)}</strong>
                </div>
                <div class="profile-item">
                    <span>Email</span>
                    <strong>${escapeHTML(student.email || "-")}</strong>
                </div>
            </div>

            <button class="secondary-button" id="editProfileButton">
                Update Personal Details
            </button>
        </div>

        <div class="content-panel">
            <h3>Academic Performance</h3>

            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Subject</th>
                            <th>Marks</th>
                            <th>Maximum</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${student.subjects.map(subject => `
                            <tr>
                                <td>${escapeHTML(subject.name)}</td>
                                <td>${subject.marks}</td>
                                <td>100</td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>

            <div class="profile-grid" style="margin-top:20px">
                <div class="profile-item">
                    <span>Total Marks</span>
                    <strong>${student.totalMarks}/400</strong>
                </div>
                <div class="profile-item">
                    <span>Average</span>
                    <strong>${student.average}%</strong>
                </div>
            </div>
        </div>

        <div class="content-panel">
            <h3>Individual Performance Analysis</h3>
            <div class="profile-grid">
                <div class="profile-item"><span>Performance Level</span><strong>${escapeHTML(student.performanceLevel || "Not available")}</strong></div>
                <div class="profile-item"><span>Strengths</span><strong>${escapeHTML((student.strengths || []).join(", ") || "Not identified")}</strong></div>
                <div class="profile-item"><span>Weak Subjects</span><strong>${escapeHTML((student.weakSubjects || []).join(", ") || "None")}</strong></div>
            </div>
            <h4>Suggestions</h4>
            <ul>${(student.suggestions || []).map(item => `<li>${escapeHTML(item)}</li>`).join("")}</ul>
        </div>

        <div class="content-panel">
            <h3>Attendance Details</h3>

            <div class="profile-grid">
                <div class="profile-item">
                    <span>Classes Attended</span>
                    <strong>${student.attendance}/50</strong>
                </div>
                <div class="profile-item">
                    <span>Attendance Percentage</span>
                    <strong>${student.attendancePercentage}%</strong>
                </div>
            </div>

            <p class="${student.critical ? "critical-highlight" : "attendance-highlight"}">
                ${student.critical
                    ? "Attention required: " + escapeHTML(student.criticalReasons.join(", "))
                    : "Your academic performance is within the configured normal range."}
            </p>
        </div>

        <div class="content-panel">
            <h3>Change Password</h3>

            <form id="changePasswordForm">
                <label>Current Password</label>
                <input type="password" id="currentPassword" required>

                <label>New Password</label>
                <input type="password" id="newPassword" minlength="4" required>

                <button class="primary-button" style="margin-top:18px">
                    Change Password
                </button>

                <p id="passwordMessage" class="message-text"></p>
            </form>
        </div>
    `;

    $("editProfileButton").addEventListener("click", () => {
        showProfileForm(student);
    });

    $("changePasswordForm").addEventListener("submit", changePassword);
}

function showProfileForm(student) {
    $("studentContent").innerHTML = `
        <div class="content-panel">
            <h3>Update Personal Details</h3>

            <form id="profileForm">
                <label>Phone Number</label>
                <input id="profilePhone" maxlength="10"
                    value="${escapeHTML(student.phone)}" required>

                <label>Email</label>
                <input id="profileEmail" type="email"
                    value="${escapeHTML(student.email || "")}">

                <label>Address</label>
                <textarea id="profileAddress">${escapeHTML(student.address || "")}</textarea>

                <div class="form-actions">
                    <button class="primary-button">Save Changes</button>
                    <button type="button" class="secondary-button"
                        id="cancelProfileButton">
                        Cancel
                    </button>
                </div>

                <p id="profileMessage" class="message-text"></p>
            </form>
        </div>
    `;

    $("profileForm").addEventListener("submit", async event => {
        event.preventDefault();

        try {
            await apiRequest("/student/profile", {
                method: "PUT",
                body: JSON.stringify({
                    phone: $("profilePhone").value.trim(),
                    email: $("profileEmail").value.trim(),
                    address: $("profileAddress").value.trim()
                })
            });

            await loadStudentDashboard();

        } catch (error) {
            showMessage("profileMessage", error.message);
        }
    });

    $("cancelProfileButton").addEventListener("click", loadStudentDashboard);
}

async function changePassword(event) {
    event.preventDefault();

    try {
        const result = await apiRequest("/student/change-password", {
            method: "PUT",
            body: JSON.stringify({
                currentPassword: $("currentPassword").value,
                newPassword: $("newPassword").value
            })
        });

        showMessage("passwordMessage", result.message, true);
        $("changePasswordForm").reset();

    } catch (error) {
        showMessage("passwordMessage", error.message);
    }
}

// --------------------------------------------------
// BUTTON EVENTS
// --------------------------------------------------

$("studentPreviewButton").addEventListener("click", () => {
    openPreview("student");
});

$("adminPreviewButton").addEventListener("click", () => {
    openPreview("admin");
});

$("closePreviewButton").addEventListener("click", () => {
    $("previewContent").classList.add("hidden");
});

$("refreshTestsButton").addEventListener("click", loadTestResults);

$("showAddStudentButton").addEventListener("click", () => {
    showAddStudentForm();
});

$("showStudentListButton").addEventListener("click", showStudentList);

$("showAnalyticsButton").addEventListener("click", showAnalytics);

// --------------------------------------------------
// INITIALIZE ENVIRONMENT
// --------------------------------------------------

async function initializeApplication() {
    try {
        const response = await fetch("/api/environment");

        if (!response.ok) {
            throw new Error("Unable to detect environment");
        }

        const data = await response.json();

        setEnvironment(data.environment);

    } catch (error) {
        $("pageHeading").textContent = "Application Connection Error";
        $("pageDescription").textContent = error.message;
    }
}

initializeApplication();
