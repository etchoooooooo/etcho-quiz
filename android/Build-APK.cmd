@echo off
setlocal
cd /d "%~dp0"
if not defined JAVA_HOME if exist "%ProgramFiles%\Android\Android Studio\jbr\bin\java.exe" set "JAVA_HOME=%ProgramFiles%\Android\Android Studio\jbr"
if not defined ANDROID_HOME if defined ANDROID_SDK_ROOT set "ANDROID_HOME=%ANDROID_SDK_ROOT%"
if not defined ANDROID_HOME if exist "%LOCALAPPDATA%\Android\Sdk" set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
if not exist "%ANDROID_HOME%\platforms\android-36\android.jar" if not exist "local.properties" goto setup
echo Building Etcho Quiz. Internet is needed the first time.
call gradlew.bat --no-daemon :app:testDebugUnitTest :app:assembleDebug
if errorlevel 1 goto failed
if not exist "app\build\outputs\apk\debug\app-debug.apk" goto failed
copy /Y "app\build\outputs\apk\debug\app-debug.apk" "Etcho-Quiz-debug.apk"
if errorlevel 1 goto failed
echo APK ready: %CD%\Etcho-Quiz-debug.apk
explorer /select,"%CD%\Etcho-Quiz-debug.apk"
pause
exit /b 0
:setup
echo Open this folder in Android Studio, install SDK Platform 36 and Build Tools, then sync Gradle.
pause
exit /b 1
:failed
echo Build failed. See the first error above. No upload or publishing was performed.
pause
exit /b 1
