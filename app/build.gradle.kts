import java.io.FileInputStream
import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// Dados da assinatura. O arquivo keystore.properties é criado por criar-assinatura.sh / .bat
// e NUNCA deve ser compartilhado nem enviado a repositórios.
val signingFile = rootProject.file("keystore.properties")
val signingProps = Properties()
if (signingFile.exists()) {
    FileInputStream(signingFile).use { signingProps.load(it) }
}

android {
    namespace = "com.letras.music"
    compileSdk = 35

    defaultConfig {
        // Use um identificador só seu (ex.: br.com.seunome.letras). O script de assinatura grava ele
        // no keystore.properties; é com ele que o app é registrado no Google.
        applicationId = signingProps.getProperty("applicationId") ?: "com.lyricflow.app"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0"
    }

    signingConfigs {
        if (signingFile.exists()) {
            create("release") {
                storeFile = rootProject.file(signingProps.getProperty("storeFile"))
                storePassword = signingProps.getProperty("storePassword")
                keyAlias = signingProps.getProperty("keyAlias")
                keyPassword = signingProps.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfigs.findByName("release")?.let { signingConfig = it }
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

// Um APK de release sem assinatura não instala: avisa antes, em vez de gerar um arquivo inútil.
gradle.taskGraph.whenReady {
    if (hasTask(":app:assembleRelease") && !signingFile.exists()) {
        throw GradleException("Falta o keystore.properties. Rode criar-assinatura.sh (Mac/Linux) ou criar-assinatura.bat (Windows) primeiro.")
    }
}

// Sem dependências externas: só APIs da própria plataforma Android.
