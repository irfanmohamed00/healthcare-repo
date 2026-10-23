const js = require("@eslint/js");
const globals = require("globals");
const reactHooks = require("eslint-plugin-react-hooks");

module.exports = [
    {
        ignores: [
            "node_modules/**",
            "dist/**",
        ],
    },

    {
        files: ["**/*.{js,jsx}"],

        languageOptions: {
            ecmaVersion: "latest",
            sourceType: "module",

            parserOptions: {
                ecmaFeatures: {
                    jsx: true,
                },
            },

            globals: {
                ...globals.browser,
                ...globals.es2021,
            },
        },

        plugins: {
            "react-hooks": reactHooks,
        },

        rules: {
            ...js.configs.recommended.rules,

            ...reactHooks.configs.recommended.rules,

            // API-loading effects intentionally update React state.
            "react-hooks/set-state-in-effect": "off",
        },
    },
];