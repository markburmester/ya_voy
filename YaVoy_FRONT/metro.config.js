const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// expo-sqlite en web carga su motor como wasm.
config.resolver.assetExts.push('wasm');

module.exports = config;
