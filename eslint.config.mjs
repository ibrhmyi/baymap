import { FlatCompat } from "@eslint/eslintrc";
const compat = new FlatCompat();
const config = [
  {
    ignores: [
      ".next/**",
      "out/**",
      "site/**",
      "next-env.d.ts",
      "playwright-report/**",
      "test-results/**",
    ],
  },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
];
export default config;
