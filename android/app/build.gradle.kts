plugins {
    id("com.android.application")
}

android {
    namespace = "cz.tatovacesta.tatamapravo"
    compileSdk = 35

    signingConfigs {
        create("durableDebug") {
            // Stejný trvalý debug klíč jako ostatní projekty Synthesis.
            val durableKeystore = file("../../../android-debug.keystore")
            require(durableKeystore.exists()) {
                "Chybí trvalý debug klíč ../../../android-debug.keystore; nový klíč se negeneruje."
            }
            storeFile = durableKeystore
            storePassword = "android"
            keyAlias = "androiddebugkey"
            keyPassword = "android"
        }
    }

    defaultConfig {
        applicationId = "cz.tatovacesta.tatamapravo"
        minSdk = 26
        targetSdk = 35
        versionCode = 20002
        versionName = "2.0.2"
    }

    buildTypes {
        release {
            signingConfig = signingConfigs.getByName("durableDebug")
            isMinifyEnabled = false
            isDebuggable = false
        }
        debug {
            signingConfig = signingConfigs.getByName("durableDebug")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}
