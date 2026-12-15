// ESLint for the backend (Node.js, CommonJS). Run: npm run lint
// Same base rules as the frontend (eslint:recommended). Existing code still has findings; they are cleaned up in
// later phases, so CI reports lint results without blocking a merge yet.
const js = require("@eslint/js");
const globals = require("globals");

module.exports = [
  {
    ignores: [
      "node_modules/**",
      "coverage/**",
      "data/**/*.mmdb",
      "assets/**",
      // These four files use ES `import` syntax inside this CommonJS backend, so they can't be parsed here.
      // Nothing requires them (server.js does not mount doctorRoutes.js), so they look unused. They are left
      // untouched in Phase 1; whether to delete or convert them is decided on the doctor-enroll branch.
      "controllers/doctorController.js",
      "controllers/doctorController-old.js",
      "routes/doctorRoutes.js",
      "routes/doctorRoutes-old.js",
    ],
  },
  js.configs.recommended,
  {
    files: ["**/*.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "commonjs",
      globals: { ...globals.node },
    },
    rules: {
      "no-unused-vars": ["error", { args: "after-used", argsIgnorePattern: "^_", caughtErrors: "none" }],
    },
  },
  {
    files: ["**/*.mjs"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: { ...globals.node },
    },
  },
];
