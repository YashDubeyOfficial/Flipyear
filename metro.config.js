const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
// The SFace model that groups photos by person.
config.resolver.assetExts.push('tflite');

module.exports = config;
