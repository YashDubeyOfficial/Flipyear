const { withAppBuildGradle } = require('expo/config-plugins');

const MARKER = '// @withAndroidRelease';

// Appended to android/app/build.gradle on every prebuild, because android/ is generated.
// The values come from environment variables that fastlane sets. Without them the
// project builds exactly as before (debug-signed, default version code).
const BLOCK = `
${MARKER}
def releaseStoreFile = System.getenv("ANDROID_KEYSTORE_PATH")
def releaseVersionCode = System.getenv("ANDROID_VERSION_CODE")
android {
    if (releaseVersionCode) {
        defaultConfig {
            versionCode releaseVersionCode.toInteger()
        }
    }
    if (releaseStoreFile) {
        signingConfigs {
            release {
                storeFile file(releaseStoreFile)
                storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")
                keyAlias System.getenv("ANDROID_KEY_ALIAS")
                keyPassword System.getenv("ANDROID_KEY_PASSWORD")
            }
        }
        buildTypes {
            release {
                signingConfig signingConfigs.release
            }
        }
    }
}
`;

module.exports = function withAndroidRelease(config) {
  return withAppBuildGradle(config, (cfg) => {
    if (!cfg.modResults.contents.includes(MARKER)) {
      cfg.modResults.contents += BLOCK;
    }
    return cfg;
  });
};
