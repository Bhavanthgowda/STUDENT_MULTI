
const COURSES = {
    CSE: [
        "Python Programming",
        "Database Management Systems",
        "Computer Networks",
        "Operating Systems"
    ],

    ECE: [
        "Digital Electronics",
        "Signals and Systems",
        "Analog Electronics",
        "Communication Systems"
    ],

    EEE: [
        "Electrical Machines",
        "Power Systems",
        "Control Systems",
        "Power Electronics"
    ],

    CV: [
        "Structural Engineering",
        "Geotechnical Engineering",
        "Transportation Engineering",
        "Environmental Engineering"
    ],

    MECH: [
        "Engineering Thermodynamics",
        "Fluid Mechanics",
        "Manufacturing Technology",
        "Machine Design"
    ],

    AIML: [
        "Python Programming",
        "Data Structures",
        "Artificial Intelligence",
        "Machine Learning"
    ]
};

const USN_BRANCH = {
    CSE: "CS",
    ECE: "EC",
    EEE: "EE",
    CV: "CV",
    MECH: "ME",
    AIML: "AI"
};

function getSubjects(branch) {
    const subjects = COURSES[branch];

    if (!subjects) {
        throw new Error("Invalid department selected");
    }

    return [...subjects];
}

module.exports = {
    COURSES,
    USN_BRANCH,
    getSubjects
};
