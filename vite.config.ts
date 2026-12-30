import { sentryVitePlugin } from "@sentry/bundler-plugins/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, lazyPlugins } from "vite-plus";
import packageJson from "./package.json" with { type: "json" };
import { versionOf } from "./src/build/version.ts";

/** The publish workflow sets both. A build made anywhere else is a development build. */
const { BUILD_NUMBER = "0-dev", BUILD_COMMIT = "local" } = process.env;
const VERSION = versionOf(packageJson.version, BUILD_NUMBER);

/** Only the build of `main` has it. It sends the source maps to Sentry, and then deletes them. */
const { SENTRY_AUTH_TOKEN } = process.env;

// https://vite.dev/config/
export default defineConfig({
  define: {
    __BUILD__: { version: VERSION, commit: BUILD_COMMIT },
  },
  staged: {
    "*": "vp check --fix",
  },
  // PDB writes this file and checks its contents.
  fmt: {
    ignorePatterns: ["rules.md"],
  },
  lint: {
    // Story files, which import the types of "plotty". A test reads them as the app does.
    ignorePatterns: ["examples/**"],
    plugins: ["react", "typescript", "oxc", "import", "jsx-a11y"],
    rules: {
      "react/rules-of-hooks": "error",
      "react/exhaustive-deps": "error",
      "react/only-export-components": [
        "warn",
        {
          allowConstantExport: true,
        },
      ],
      // Project rule: everything is typed. See AGENTS.md.
      "typescript/no-explicit-any": "error",
      "typescript/ban-ts-comment": "error",
      "typescript/no-unsafe-argument": "error",
      "typescript/no-unsafe-assignment": "error",
      "typescript/no-unsafe-call": "error",
      "typescript/no-unsafe-declaration-merging": "error",
      "typescript/no-unsafe-enum-comparison": "error",
      "typescript/no-unsafe-function-type": "error",
      "typescript/no-unsafe-member-access": "error",
      "typescript/no-unsafe-return": "error",
      "typescript/no-unsafe-unary-minus": "error",
      "typescript/no-unsafe-type-assertion": "error",
      "typescript/no-unsafe-enum-assignment": "error",
      "typescript/no-unsafe-class-instance-assignment": "error",
      "typescript/no-floating-promises": "error",
      "import/no-cycle": "error",
      // Accessibility.
      "jsx-a11y/alt-text": "error",
      "jsx-a11y/anchor-ambiguous-text": "error",
      "jsx-a11y/anchor-has-content": "error",
      "jsx-a11y/anchor-is-valid": "error",
      "jsx-a11y/aria-activedescendant-has-tabindex": "error",
      "jsx-a11y/aria-props": "error",
      "jsx-a11y/aria-proptypes": "error",
      "jsx-a11y/aria-role": "error",
      "jsx-a11y/aria-unsupported-elements": "error",
      "jsx-a11y/autocomplete-valid": "error",
      "jsx-a11y/click-events-have-key-events": "error",
      "jsx-a11y/control-has-associated-label": "error",
      "jsx-a11y/heading-has-content": "error",
      "jsx-a11y/html-has-lang": "error",
      "jsx-a11y/iframe-has-title": "error",
      "jsx-a11y/img-redundant-alt": "error",
      "jsx-a11y/interactive-supports-focus": "error",
      "jsx-a11y/label-has-associated-control": "error",
      "jsx-a11y/lang": "error",
      "jsx-a11y/media-has-caption": "error",
      "jsx-a11y/mouse-events-have-key-events": "error",
      "jsx-a11y/no-access-key": "error",
      "jsx-a11y/no-aria-hidden-on-focusable": "error",
      "jsx-a11y/no-autofocus": "error",
      "jsx-a11y/no-distracting-elements": "error",
      "jsx-a11y/no-interactive-element-to-noninteractive-role": "error",
      "jsx-a11y/no-noninteractive-element-interactions": "error",
      "jsx-a11y/no-noninteractive-element-to-interactive-role": "error",
      "jsx-a11y/no-noninteractive-tabindex": "error",
      "jsx-a11y/no-redundant-roles": "error",
      "jsx-a11y/no-static-element-interactions": "error",
      "jsx-a11y/prefer-tag-over-role": "error",
      "jsx-a11y/role-has-required-aria-props": "error",
      "jsx-a11y/role-supports-aria-props": "error",
      "jsx-a11y/scope": "error",
      "jsx-a11y/tabindex-no-positive": "error",
      "vite-plus/prefer-vite-plus-imports": "error",
      "vite-plus/vitest-matcher-types": "error",
    },
    // Layers import only from the layers below them. See doc/quality.md.
    overrides: [
      {
        files: ["src/model/**"],
        rules: {
          "no-restricted-imports": [
            "error",
            {
              patterns: [
                {
                  group: [
                    "react",
                    "react/*",
                    "react-dom",
                    "react-dom/*",
                    "**/storage/**",
                    "**/state/**",
                    "**/features/**",
                    "**/editor/**",
                    "**/ui/**",
                    "**/theme/**",
                  ],
                  message: "The model uses no React and nothing from other layers.",
                },
              ],
            },
          ],
        },
      },
      {
        files: ["src/storage/**"],
        rules: {
          "no-restricted-imports": [
            "error",
            {
              patterns: [
                {
                  group: [
                    "react",
                    "react/*",
                    "react-dom",
                    "react-dom/*",
                    "**/state/**",
                    "**/features/**",
                    "**/editor/**",
                    "**/ui/**",
                    "**/theme/**",
                  ],
                  message: "Storage uses only the model.",
                },
              ],
            },
          ],
        },
      },
      {
        files: ["src/state/**"],
        rules: {
          "no-restricted-imports": [
            "error",
            {
              patterns: [
                {
                  group: ["**/features/**", "**/editor/**", "**/ui/**"],
                  message: "State uses only storage and the model.",
                },
              ],
            },
          ],
        },
      },
    ],
    options: {
      denyWarnings: true,
      typeAware: true,
      typeCheck: true,
    },
    jsPlugins: [
      {
        name: "vite-plus",
        specifier: "vite-plus/oxlint-plugin",
      },
    ],
  },
  test: {
    include: ["src/**/*.test.{ts,tsx}", "ci/**/*.test.ts"],
    // Without this, tests see every stylesheet as empty.
    css: true,
    coverage: {
      provider: "v8",
      include: ["src/model/**", "src/storage/**", "src/state/**"],
      // Hooks are tested in the browser, with the screens that use them.
      exclude: ["**/*.test.ts", "src/state/use*.ts"],
      reporter: ["text"],
      thresholds: {
        "src/model/**": { statements: 90, branches: 90, functions: 90, lines: 90 },
        "src/storage/**": { statements: 90, branches: 90, functions: 90, lines: 90 },
        "src/state/**": { statements: 90, branches: 90, functions: 90, lines: 90 },
      },
    },
  },
  plugins: lazyPlugins(() => [
    react(),
    SENTRY_AUTH_TOKEN
      ? sentryVitePlugin({
          org: "trebizondoculpepper",
          project: "plotty",
          authToken: SENTRY_AUTH_TOKEN,
          release: { name: `plotty@${VERSION}`, inject: false },
          telemetry: false,
          // Reports are worth less without the maps, but the page matters more than they do.
          errorHandler: (error) => console.warn(`No source maps for Sentry: ${error.message}`),
        })
      : null,
  ]),
});
