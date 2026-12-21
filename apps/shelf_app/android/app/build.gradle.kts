plugins {
    id("com.android.application")
    id("kotlin-android")
    id("dev.flutter.flutter-gradle-plugin")
}

android {
    namespace = "com.example.shelfapp"
    compileSdk = flutter.compileSdkVersion

    defaultConfig {
        applicationId = "com.example.shelfapp"
        minSdk = 23
        targetSdk = flutter.targetSdkVersion
        versionCode = 1
        versionName = "1.0.0"
    }

    flavorDimensions += "env"

    productFlavors {
        create("dev") {
            dimension = "env"
            applicationIdSuffix = ".dev"
            resValue("string", "app_name", "Shelf Dev")
        }
        create("staging") {
            dimension = "env"
            applicationIdSuffix = ".staging"
            resValue("string", "app_name", "Shelf Staging")
        }
        create("prod") {
            dimension = "env"
            resValue("string", "app_name", "Shelf")
        }
    }
}
