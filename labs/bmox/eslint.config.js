// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    // Supabase Edge Functions run on Deno and use npm: specifiers. They are
    // deployed and checked independently from the Expo/Node application.
    ignores: ['dist/**', '.expo/**', 'supabase/functions/**'],
  },
]);
