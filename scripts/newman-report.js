
const fs = require("fs");
const path = require("path");

const inputFile = path.join(__dirname, "../test-results/newman-results.json");
const outputFile = path.join(__dirname, "../data/test-report.json");

if (!fs.existsSync(inputFile)) {
    console.error("Newman results file not found:", inputFile);
    process.exit(1);
}

const report = JSON.parse(fs.readFileSync(inputFile, "utf8"));

const assertions = [];

function collectItems(items) {
    for (const item of items || []) {
        if (item.item) {
            collectItems(item.item);
        }

        if (item.response || item.event) {
            const execution = report.run.executions.find(
                (entry) => entry.item.id === item.id
            );

            if (execution) {
                const failures = execution.assertions || [];

                for (const assertion of failures) {
                    assertions.push({
                        name: assertion.assertion || execution.item.name,
                        endpoint:
                            execution.request.method +
                            " " +
                            execution.request.url.toString(),
                        expected: "Assertion should pass",
                        actual: assertion.error
                            ? assertion.error.message
                            : "Assertion passed",
                        status: assertion.error ? "FAIL" : "PASS"
                    });
                }
            }
        }
    }
}

collectItems(report.collection.item);

const total = assertions.length;
const passed = assertions.filter(test => test.status === "PASS").length;
const failed = total - passed;

const finalReport = {
    total,
    passed,
    failed,
    generatedAt: new Date().toISOString(),
    tests: assertions.map((test, index) => ({
        number: index + 1,
        ...test
    }))
};

fs.mkdirSync(path.dirname(outputFile), { recursive: true });
fs.writeFileSync(outputFile, JSON.stringify(finalReport, null, 2));

console.log("Newman dashboard report generated.");
console.log(`Total: ${total}, Passed: ${passed}, Failed: ${failed}`);

if (total === 0) {
    console.error("No test assertions were found.");
    process.exit(1);
}
