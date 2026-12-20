
pipeline {
    agent any

    environment {
        IMAGE_NAME = 'student-management:latest'
        NETWORK_NAME = 'student-management-network'
    }

    stages {

        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Install Dependencies') {
            steps {
                bat 'npm install'
            }
        }

        stage('Build Docker Image') {
            steps {
                bat 'docker build -t %IMAGE_NAME% .'
            }
        }

        stage('Create Docker Network') {
            steps {
                bat '''
                    docker network inspect %NETWORK_NAME% >NUL 2>&1
                    IF ERRORLEVEL 1 docker network create %NETWORK_NAME%
                '''
            }
        }

        stage('Deploy DEV') {
            steps {
                bat '''
                    docker rm -f student-dev 2>NUL

                    docker run -d ^
                      --name student-dev ^
                      --network %NETWORK_NAME% ^
                      -p 3001:3000 ^
                      -v student-dev-data:/app/data ^
                      -e NODE_ENV=development ^
                      -e PORT=3000 ^
                      -e JWT_SECRET=dev_student_secret ^
                      %IMAGE_NAME%

                    powershell -NoProfile -Command "Start-Sleep -Seconds 5"
                    curl.exe --fail http://localhost:3001/api/health
                '''
            }
        }

        stage('Deploy TEST') {
            
           
stage('Deploy TEST') {
    steps {
        bat '''
            docker rm -f student-test 2>NUL

            docker run -d ^
              --name student-test ^
              --network student-management-network ^
              -p 3002:3000 ^
              -v student-test-data:/app/data ^
              -e NODE_ENV=test ^
              -e PORT=3000 ^
              -e JWT_SECRET=test_student_secret ^
              student-management:latest

            powershell -NoProfile -ExecutionPolicy Bypass -Command "$ready = $false; for ($i = 1; $i -le 15; $i++) { try { $r = Invoke-RestMethod -Uri 'http://localhost:3002/api/health' -TimeoutSec 3; if ($r.status -eq 'UP') { Write-Host 'TEST API is ready'; $ready = $true; break } } catch { Write-Host ('Waiting for TEST API: attempt ' + $i) }; Start-Sleep -Seconds 2 }; if (-not $ready) { docker logs student-test; exit 1 }"

            if not exist test-results mkdir test-results
        '''
    }
}


        stage('Newman API Testing') {
            steps {
                bat 'npm test'
            }
        }

        stage('Generate Test Dashboard Report') {
            steps {
                bat 'npm run generate-report'
                bat 'docker cp data/test-report.json student-test:/app/data/test-report.json'
            }
        }

        stage('Deploy PROD') {
            steps {
                bat '''
                    docker rm -f student-prod 2>NUL

                    docker run -d ^
                      --name student-prod ^
                      --network %NETWORK_NAME% ^
                      -p 3003:3000 ^
                      -v student-prod-data:/app/data ^
                      -e NODE_ENV=production ^
                      -e PORT=3000 ^
                      -e JWT_SECRET=prod_student_secret ^
                      %IMAGE_NAME%

                   powershell -NoProfile -Command "Start-Sleep -Seconds 5"
                    curl.exe --fail http://localhost:3003/api/health
                '''
            }
        }
    }

    post {
        success {
            echo 'SUCCESS: Newman tests passed and PROD deployment completed.'
        }

        failure {
            echo 'FAILURE: Pipeline stopped. PROD deployment was not completed if an earlier stage failed.'
        }

        always {
            echo 'Student Management DevOps Pipeline finished.'
        }
    }
}
