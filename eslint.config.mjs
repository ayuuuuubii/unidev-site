import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Static demo templates, built ZIPs and local test tooling are plain browser JS, not app code.
    "public/**",
    "release/**",
    "private/**",
    ".taste-skill/**",
    "scripts/**",
    // React Native template for the code export, checked in its own Expo project (see lib/studio/expo).
    "expo-template/**",
    // Effect code exported as is by a design tool (see components/home/Gradient.tsx).
    "lib/custom-effects/**",
  ]),
]);

export default eslintConfig;
