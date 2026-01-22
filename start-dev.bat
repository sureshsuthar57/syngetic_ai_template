@echo off
REM Ensure a local .env exists; if missing, copy from .env.template
IF NOT EXIST ".env" (
  IF EXIST ".env.template" (
    echo .env not found. Creating from .env.template...
    copy /Y ".env.template" ".env" >nul
  ) ELSE (
    echo WARNING: .env and .env.template not found. Proceeding without environment file.
  )
)

REM Start Azure Static Web Apps CLI with Vite dev server
swa start http://localhost:4200 --run "npm run dev"