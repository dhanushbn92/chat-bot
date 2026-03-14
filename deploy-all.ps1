# deploy-all.ps1
# This script automates both Backend (Google Cloud Run) and Frontend (Firebase Hosting) deployment.

$ErrorActionPreference = "Stop"

$PROJECT_ID = "chat-bot-d4564"
$REGION = "us-central1"
$BACKEND_SERVICE = "reflection-guide-backend"
$BACKEND_IMAGE = "gcr.io/$PROJECT_ID/$BACKEND_SERVICE"

Write-Host "🚀 Starting Full Deployment for $PROJECT_ID..." -ForegroundColor Cyan

# 1. Backend Deployment
Write-Host "`n📦 [1/2] Deploying Backend to Cloud Run..." -ForegroundColor Yellow
Write-Host "Setting project to $PROJECT_ID..."
& gcloud config set project $PROJECT_ID

Write-Host "Building and submitting container image..."
& gcloud builds submit --tag $BACKEND_IMAGE

Write-Host "Deploying to Cloud Run..."
& gcloud run deploy $BACKEND_SERVICE `
  --image $BACKEND_IMAGE `
  --platform managed `
  --region $REGION `
  --allow-unauthenticated

# 2. Frontend Deployment
Write-Host "`n🌐 [2/2] Deploying Frontend to Firebase Hosting..." -ForegroundColor Yellow
Push-Location frontend

Write-Host "Building production assets..."
& npm run build

Write-Host "Deploying to Firebase..."
& firebase deploy --only hosting

Pop-Location

Write-Host "`n✅ Full Deployment Complete!" -ForegroundColor Green
Write-Host "Visit: https://reflection-guide.web.app" -ForegroundColor Cyan
