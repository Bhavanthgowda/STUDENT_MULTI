pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
    }

    environment {
        IMAGE_NAME = 'student-management'
        NETWORK_NAME = 'student-management-network'
        ADMIN_USERNAME = 'admin'
        ADMIN_PASSWORD = 'Admin@123'
        SESSION_SECRET = 'change-this-demo-secret-before-public-deployment'
    }

    stages {
        stage('Checkout Source Code') {
            steps { checkout scm }
        }

        stage('Build Three Environment Images') {
            steps {
                bat 'docker build -t %IMAGE_NAME%:%BUILD_NUMBER% .'
                bat 'docker tag %IMAGE_NAME%:%BUILD_NUMBER% %IMAGE_NAME%:dev'
                bat 'docker tag %IMAGE_NAME%:%BUILD_NUMBER% %IMAGE_NAME%:test'
                bat 'docker tag %IMAGE_NAME%:%BUILD_NUMBER% %IMAGE_NAME%:prod'
                bat 'docker network create %NETWORK_NAME% 2>NUL || exit /b 0'
            }
        }

        stage('Deploy DEV Environment') {
            steps {
                bat 'docker rm -f student-dev 2>NUL || exit /b 0'
                bat 'docker volume create student-dev-data'
                bat 'docker run -d --name student-dev --network %NETWORK_NAME% -p 3001:3000 -e NODE_ENV=development -e ADMIN_USERNAME=%ADMIN_USERNAME% -e ADMIN_PASSWORD=%ADMIN_PASSWORD% -e SESSION_SECRET=%SESSION_SECRET% -v student-dev-data:/app/data %IMAGE_NAME%:dev'
                powershell 'for ($i=0; $i -lt 30; $i++) { try { $r=Invoke-RestMethod http://localhost:3001/health -TimeoutSec 2; if ($r.status -eq "UP") { Write-Host "DEV is healthy"; exit 0 } } catch {}; Start-Sleep -Seconds 2 }; throw "DEV health check failed"'
            }
        }

        stage('Prepare TEST Environment') {
            steps {
                bat 'docker rm -f student-test 2>NUL || exit /b 0'
                bat 'docker volume rm student-test-data 2>NUL || exit /b 0'
                bat 'docker volume create student-test-data'
                bat 'docker run -d --name student-test --network %NETWORK_NAME% -p 3002:3000 -e NODE_ENV=test -e ADMIN_USERNAME=%ADMIN_USERNAME% -e ADMIN_PASSWORD=%ADMIN_PASSWORD% -e SESSION_SECRET=%SESSION_SECRET% -v student-test-data:/app/data %IMAGE_NAME%:test'
                powershell 'for ($i=0; $i -lt 30; $i++) { try { $r=Invoke-RestMethod http://localhost:3002/health -TimeoutSec 2; if ($r.status -eq "UP") { Write-Host "TEST is healthy"; exit 0 } } catch {}; Start-Sleep -Seconds 2 }; throw "TEST health check failed"'
            }
        }

        stage('Run Automated API Tests') {
            steps {
                bat 'docker exec student-test npm test'
            }
        }

        stage('Deploy PROD Environment') {
            steps {
                bat 'docker rm -f student-prod 2>NUL || exit /b 0'
                bat 'docker volume create student-prod-data'
                bat 'docker run -d --name student-prod --network %NETWORK_NAME% -p 3003:3000 -e NODE_ENV=production -e ADMIN_USERNAME=%ADMIN_USERNAME% -e ADMIN_PASSWORD=%ADMIN_PASSWORD% -e SESSION_SECRET=%SESSION_SECRET% -v student-prod-data:/app/data %IMAGE_NAME%:prod'
                powershell 'for ($i=0; $i -lt 30; $i++) { try { $r=Invoke-RestMethod http://localhost:3003/health -TimeoutSec 2; if ($r.status -eq "UP") { Write-Host "PROD is healthy"; exit 0 } } catch {}; Start-Sleep -Seconds 2 }; throw "PROD health check failed"'
            }
        }
    }

    post {
        success { echo 'SUCCESS: All three images built, tests passed, and PROD is deployed.' }
        failure { echo 'FAILED: Pipeline stopped. PROD is not deployed if TEST failed.' }
    }
}
