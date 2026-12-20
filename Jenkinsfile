
pipeline {
    agent any

    environment {
        IMAGE_NAME = 'student-management'
        NETWORK_NAME = 'student-management-network'
    }

    stages {

        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Build Docker Image') {
            steps {
                script {
                    sh 'docker build -t student-management:latest .'
                }
            }
        }

        stage('Create Docker Network') {
            steps {
                sh '''
                    docker network inspect ${NETWORK_NAME} >/dev/null 2>&1 ||
                    docker network create ${NETWORK_NAME}
                '''
            }
        }

        stage('Deploy DEV') {
            steps {
                sh '''
                    docker rm -f student-dev || true

                    docker run -d \
                      --name student-dev \
                      --network ${NETWORK_NAME} \
                      -p 3001:3000 \
                      -e NODE_ENV=development \
                      -e PORT=3000 \
                      -e JWT_SECRET=dev_student_secret \
                      ${IMAGE_NAME}:latest

                    sleep 5
                    curl --fail http://localhost:3001/api/health
                '''
            }
        }

        stage('Deploy TEST') {
            steps {
                sh '''
                    docker rm -f student-test || true

                    docker run -d \
                      --name student-test \
                      --network ${NETWORK_NAME} \
                      -p 3002:3000 \
                      -e NODE_ENV=test \
                      -e PORT=3000 \
                      -e JWT_SECRET=test_student_secret \
                      ${IMAGE_NAME}:latest

                    sleep 5
                    curl --fail http://localhost:3002/api/health

                    mkdir -p test-results
                '''
            }
        }

        stage('Newman API Testing') {
            steps {
                sh '''
                    docker run --rm \
                      --network ${NETWORK_NAME} \
                      -v "$WORKSPACE:/workspace" \
                      -w /workspace \
                      node:20-alpine \
                      sh -c "npm install --no-save newman && \
                      mkdir -p test-results && \
                      npx newman run tests/Student-API-Tests.json \
                      --env-var baseUrl=http://student-test:3000 \
                      --reporters cli,json \
                      --reporter-json-export test-results/newman-results.json"
                '''
            }
        }

        stage('Generate Test Dashboard Report') {
            steps {
                sh '''
                    node scripts/newman-report.js
                '''
            }
        }

        stage('Deploy PROD') {
            steps {
                sh '''
                    docker rm -f student-prod || true

                    docker run -d \
                      --name student-prod \
                      --network ${NETWORK_NAME} \
                      -p 3003:3000 \
                      -e NODE_ENV=production \
                      -e PORT=3000 \
                      -e JWT_SECRET=prod_student_secret \
                      ${IMAGE_NAME}:latest

                    sleep 5
                    curl --fail http://localhost:3003/api/health
                '''
            }
        }
    }

    post {
        success {
            echo 'SUCCESS: All tests passed. Production deployment completed.'
        }

        failure {
            echo 'FAILURE: Pipeline stopped. Check the failed stage and test report.'
        }

        always {
            echo 'Student Management DevOps Pipeline finished.'
        }
    }
}
