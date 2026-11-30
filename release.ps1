param(
    [string]$NewVersion
)

if (-not $NewVersion) {
    $NewVersion = Read-Host "Enter new version (e.g., 1.3.6)"
}

if (-not $NewVersion -match '^\d+\.\d+\.\d+$') {
    Write-Host "Error: Version must be in X.Y.Z format" -ForegroundColor Red
    exit 1
}

$TagName = "v$NewVersion"
$CommitMessage = "Release v$NewVersion"

Write-Host "Starting release $NewVersion..." -ForegroundColor Cyan

# Читаем старую версию через Node.js (безопасно)
$OldVersion = node -p "require('./package.json').version"
Write-Host "Previous version: $OldVersion" -ForegroundColor Yellow

# --- Шаг 1: Обновляем версию через Node.js (сохраняет в UTF-8) ---
Write-Host "Step 1: Updating package.json..." -ForegroundColor Green
node -e "const fs = require('fs'); const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8')); pkg.version = '$NewVersion'; fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n', 'utf8');"
Write-Host "Version updated to $NewVersion" -ForegroundColor Green

# --- Шаг 2: Финальная проверка сборки ---
Write-Host "Step 2: Running npm run build..." -ForegroundColor Green
npm run build
if ($LASTEXITCODE -ne 0) { 
    Write-Host "Build failed! Aborting release." -ForegroundColor Red
    exit 1 
}

# --- Шаг 3: Коммит изменений ---
Write-Host "Step 3: Git commit..." -ForegroundColor Green
git status
git add .
git commit -m "$CommitMessage"

# --- Шаг 4: Создание тега ---
Write-Host "Step 4: Creating tag $TagName..." -ForegroundColor Green
git tag $TagName

# --- Шаг 5: Сборка production-релиза ---
Write-Host "Step 5: Running npm run electron:build..." -ForegroundColor Green
npm run electron:build
if ($LASTEXITCODE -ne 0) { 
    Write-Host "Electron build failed! Aborting release." -ForegroundColor Red
    exit 1 
}

# --- Шаг 6: Удаляем старые файлы ---
Write-Host "Removing old artifacts for version $OldVersion..." -ForegroundColor Green
$OldSetup = "release\SV-Post-$OldVersion-Setup.exe"
$OldBlockmap = "release\SV-Post-$OldVersion-Setup.exe.blockmap"

if (Test-Path $OldSetup) {
    Remove-Item $OldSetup -Force
    Write-Host "Removed $OldSetup" -ForegroundColor Green
}
if (Test-Path $OldBlockmap) {
    Remove-Item $OldBlockmap -Force
    Write-Host "Removed $OldBlockmap" -ForegroundColor Green
}

# --- Шаг 7: Пуш на GitHub ---
Write-Host "Step 7: Pushing to GitHub..." -ForegroundColor Green
git -c credential.helper= push https://github.com/GreyArea63/SV-Post.git main
git -c credential.helper= push https://github.com/GreyArea63/SV-Post.git $TagName

Write-Host "Release $NewVersion completed successfully!" -ForegroundColor Cyan