@echo off
REM Cria a sua chave de assinatura (keystore) e o keystore.properties usado pelo Gradle.
REM Rode UMA vez. Guarde o arquivo .jks e a senha em local seguro (faca backup!).
setlocal
cd /d "%~dp0"

if exist keystore.properties (
  echo Ja existe um keystore.properties. Apague-o e o .jks so se quiser trocar de chave.
  exit /b 1
)
where keytool >nul 2>nul || (
  echo keytool nao encontrado. Instale o JDK 17 ou use o JDK do Android Studio ^(pasta jbr\bin^).
  exit /b 1
)

set /p NOME=Seu nome SEM acentos (aparece no certificado): 
set /p APPID=Identificador do app, so minusculas, ex.: br.com.seunome.letras: 
set /p SENHA=Crie uma senha (letras e numeros, sem espacos nem & %% ^^ ! ^< ^>; minimo 6): 

set JKS=letras-release.jks
keytool -genkeypair -v -keystore "%JKS%" -alias letras -keyalg RSA -keysize 4096 -validity 36500 -storepass "%SENHA%" -keypass "%SENHA%" -dname "CN=%NOME%, O=%NOME%, C=BR"
if errorlevel 1 exit /b 1

(
  echo storeFile=%JKS%
  echo storePassword=%SENHA%
  echo keyAlias=letras
  echo keyPassword=%SENHA%
  echo applicationId=%APPID%
) > keystore.properties

echo.
echo Pronto. Impressao digital ^(SHA-256^) da sua chave, usada no registro do app:
keytool -list -v -keystore "%JKS%" -alias letras -storepass "%SENHA%" | findstr "SHA256:"
echo.
echo Agora compile:  gradlew.bat assembleRelease
echo APK: app\build\outputs\apk\release\app-release.apk
echo FACA BACKUP de %JKS% e da senha. Sem eles nao da para atualizar nem registrar o app.
