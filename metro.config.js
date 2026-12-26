// Points app code's `react-native` imports at src/i18n/rn-shim.tsx so <Text> can auto-translate.
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const shim = path.resolve(__dirname, 'src/i18n/rn-shim.tsx');
const appDirs = [path.resolve(__dirname, 'app') + path.sep, path.resolve(__dirname, 'src') + path.sep];
const skip = path.resolve(__dirname, 'src/i18n') + path.sep;

// Web: expo-sqlite runs SQLite as WebAssembly.
config.resolver.assetExts.push('wasm');

// Web: lets several tabs be open at once (each gets its own copy of the game data).
const tabVfs = path.resolve(__dirname, 'src/db/webTabVfs.js');
const sqliteWeb = path.join('expo-sqlite', 'web') + path.sep;

// Web: the build asks for each React Native part by its own path. Pressable gets screen reader states (see the file).
const webPressable = path.resolve(__dirname, 'src/i18n/webPressable.tsx');

const upstream = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const from = context.originModulePath || '';
  if (moduleName === 'react-native' && !from.startsWith(skip) && appDirs.some((d) => from.startsWith(d))) {
    return { type: 'sourceFile', filePath: shim };
  }
  if (/^react-native-web\/dist\/(exports|cjs\/exports)\/Pressable$/.test(moduleName) && !from.startsWith(skip) && appDirs.some((d) => from.startsWith(d))) {
    return { type: 'sourceFile', filePath: webPressable };
  }
  if (moduleName === './wa-sqlite/AccessHandlePoolVFS' && from.includes(sqliteWeb)) {
    return { type: 'sourceFile', filePath: tabVfs };
  }
  return upstream ? upstream(context, moduleName, platform) : context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
