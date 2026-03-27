module.exports = {
  extends: ["../../packages/eslint-config/index.js", "next/core-web-vitals"],
  rules: {
    // Next.js specific overrides
    "@next/next/no-html-link-for-pages": "off",
  },
};
