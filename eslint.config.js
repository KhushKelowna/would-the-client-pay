import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["node_modules/", "coverage/", "jobs/", "site/"] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  { files: ["web/**/*.js"], languageOptions: { globals: { document: "readonly" } } },
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
    },
  },
);
