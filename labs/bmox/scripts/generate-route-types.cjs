// SDK 54 / expo-router 6: uses the same generator as Expo CLI, without running a dev server.
const fs = require("node:fs");
const path = require("node:path");
const {
  getTypedRoutesDeclarationFile,
} = require("expo-router/build/typed-routes/generate");
const context =
  require("expo-router/build/testing-library/require-context-ponyfill").default;
const { EXPO_ROUTER_CTX_IGNORE } = require("expo-router/_ctx-shared");
const source = path.resolve("src/app");
const output = path.resolve(".expo/types");
fs.mkdirSync(output, { recursive: true });
fs.writeFileSync(
  path.join(output, "router.d.ts"),
  getTypedRoutesDeclarationFile(context(source, true, EXPO_ROUTER_CTX_IGNORE)),
);
console.log("Generated Expo route types from src/app.");
