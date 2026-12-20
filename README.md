
# Student Data Management System

## Project Overview

A Student Data Management System integrated with a DevOps automation pipeline. The project uses Docker, Jenkins and Newman to automate application deployment and API testing.

## Technologies Used

- Node.js and Express.js
- HTML, CSS and JavaScript
- Docker
- Jenkins
- Newman
- Git and GitHub

## Deployment Environments

| Environment | Port | Purpose |
|---|---:|---|
| DEV | 3001 | Interface preview |
| TEST | 3002 | Automated API testing |
| PROD | 3003 | Functional student management application |

## Main Features

### Admin
- Add, view, edit and delete student records.
- Search and filter students.
- View student performance analytics.
- Identify students requiring academic attention.

### Student
- Secure student login.
- View personal details, marks and attendance.
- Update permitted personal details.
- Change password.

## Automated Testing

Newman executes the API test collection:

`tests/Student-API-Tests.json`

The test suite includes student authentication, CRUD operations, validation, analytics and authorization checks.

## Running Locally

Install dependencies:

```bash
npm install
```

Start the application:

```bash
npm start
```

## DevOps Pipeline

1. Checkout source code from GitHub.
2. Build the Docker image.
3. Deploy the DEV environment.
4. Deploy the TEST environment.
5. Execute automated Newman tests.
6. Generate the test dashboard report.
7. Deploy PROD after successful testing.

## Access

- DEV: http://localhost:3001
- TEST: http://localhost:3002
- PROD: http://localhost:3003
