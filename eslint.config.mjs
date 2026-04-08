import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";

const config = [
  ...nextCoreWebVitals,
  ...nextTypeScript,
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      "mobile/**",
      "archive/**",
      "create-house-app/**",
      "components/customer/**",
      "components/shared/**",
      "components/marketing/**",
      "lib/services/**",
      "public/uploads/**",
      "coverage/**",
    ],
  },
];

export default config;
