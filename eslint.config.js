import js from "@eslint/js";
export default [
  { ignores: ["dist/**", "node_modules/**"] },
  js.configs.recommended,
  {
    files: ["app.js"],
    languageOptions: {
      globals: Object.fromEntries(
        ["document", "localStorage"].map((name) => [name, "readonly"]),
      ),
    },
    rules: { "no-empty": ["error", { allowEmptyCatch: true }] },
  },
  {
    files: ["scripts/**/*.mjs", "tests/**/*.mjs", "bot/**/*.mjs"],
    languageOptions: {
      globals: {
        process: "readonly",
        structuredClone: "readonly",
        console: "readonly",
        URL: "readonly",
        Buffer: "readonly",
      },
    },
  },
];
