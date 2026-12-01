const { withAppBuildGradle } = require('expo/config-plugins');

function withWindowsObjectPaths(config) {
  return withAppBuildGradle(config, (mod) => {
    const flag = '-DCMAKE_OBJECT_PATH_MAX=240';
    // Ninja on Windows needs CMake to hash long React Native codegen paths.
    if (!mod.modResults.contents.includes(flag)) {
      mod.modResults.contents = mod.modResults.contents.replace('    defaultConfig {', `    defaultConfig {
        if (System.getProperty('os.name').startsWith('Windows')) {
            externalNativeBuild {
                cmake { arguments "${flag}" }
            }
        }`);
    }
    return mod;
  });
}

module.exports = ({ config }) => {
  const googleServicesFile = process.env.ET4711_PUSH_GOOGLE_SERVICES_FILE;
  return withWindowsObjectPaths({
    ...config,
    android: {
      ...config.android,
      package: 'com.et4711.fieldservice.dev',
      ...(googleServicesFile ? { googleServicesFile } : {}),
    },
    plugins: [...config.plugins, 'expo-notifications'],
  });
};
