// ESLint configuration for the Keyguard client, replacing the former tslint configuration (tslint:recommended with
// our overrides). Rules marked "tslint:" correspond to the equivalent tslint rule.
import eslint from '@eslint/js';
import stylistic from '@stylistic/eslint-plugin';
import tseslint from 'typescript-eslint';
import { defineConfig } from 'eslint/config';

export default defineConfig(
    {
        ignores: ['build/', 'dist/', 'types/'],
    },
    {
        files: ['src/**/*.ts'],
        extends: [
            eslint.configs.recommended,
            tseslint.configs.recommended,
        ],
        linterOptions: { reportUnusedDisableDirectives: 'error' },
        plugins: {
            '@stylistic': stylistic,
        },
        rules: {
            // Formatting
            '@stylistic/quotes': ['error', 'single'], // tslint: quotemark
            '@stylistic/no-tabs': 'error', // tslint: indent (tslint only enforced spaces, not the indentation depth)
            '@stylistic/max-len': ['error', { code: 120 }], // tslint: max-line-length
            '@stylistic/semi': ['error', 'always'], // tslint: semicolon
            '@stylistic/comma-dangle': ['error', 'always-multiline'], // tslint: trailing-comma
            '@stylistic/eol-last': 'error', // tslint: eofline
            '@stylistic/no-trailing-spaces': 'error', // tslint: no-trailing-whitespace
            '@stylistic/no-multiple-empty-lines': ['error', { max: 1 }], // tslint: no-consecutive-blank-lines
            '@stylistic/brace-style': ['error', '1tbs', { allowSingleLine: true }], // tslint: one-line
            '@stylistic/spaced-comment': ['error', 'always', { markers: ['/'] }], // tslint: comment-format
            '@stylistic/new-parens': 'error', // tslint: new-parens
            '@stylistic/type-annotation-spacing': 'error', // tslint: typedef-whitespace
            '@stylistic/no-extra-semi': 'error', // tslint: semicolon (unnecessary semicolons)
            '@stylistic/arrow-parens': 'error', // tslint: arrow-parens
            '@stylistic/quote-props': ['error', 'consistent-as-needed'], // tslint: object-literal-key-quotes
            '@stylistic/space-before-function-paren': ['error', { // tslint: space-before-function-paren
                anonymous: 'never',
                named: 'never',
                asyncArrow: 'always',
            }],
            // tslint: whitespace, one-line check-whitespace, import-spacing
            '@stylistic/keyword-spacing': 'error',
            '@stylistic/space-before-blocks': 'error',
            '@stylistic/space-infix-ops': ['error', { ignoreTypes: true }],
            '@stylistic/comma-spacing': 'error',
            '@stylistic/semi-spacing': 'error',

            // Code style
            curly: ['error', 'multi-line'], // tslint: curly ignore-same-line
            eqeqeq: ['error', 'always', { null: 'ignore' }], // tslint: triple-equals
            'one-var': ['error', 'never'], // tslint: one-variable-per-declaration
            'object-shorthand': 'error', // tslint: object-literal-shorthand
            'dot-notation': 'error', // tslint: no-string-literal
            'no-bitwise': 'error', // tslint: no-bitwise
            'no-caller': 'error', // tslint: no-arg
            'no-eval': 'error', // tslint: no-eval
            'no-new-wrappers': 'error', // tslint: no-construct
            'no-throw-literal': 'error', // tslint: no-string-throw
            radix: 'error', // tslint: radix
            'arrow-body-style': 'error', // tslint: arrow-return-shorthand (also for multi-line bodies)
            'constructor-super': 'error', // tslint: no-duplicate-super (tsc does not catch duplicate calls)
            'guard-for-in': 'error', // tslint: forin
            'no-cond-assign': ['error', 'always'], // tslint: no-conditional-assignment
            'no-labels': ['error', { allowLoop: true, allowSwitch: true }], // tslint: label-position
            'no-new': 'error', // tslint: no-unused-expression (without allow-new)
            'prefer-arrow-callback': ['error', { allowNamedFunctions: true }], // tslint: only-arrow-functions
            '@typescript-eslint/adjacent-overload-signatures': 'error', // tslint: adjacent-overload-signatures
            '@typescript-eslint/consistent-type-assertions': 'error', // tslint: no-angle-bracket-type-assertion
            '@typescript-eslint/no-empty-function': 'error', // tslint: no-empty (function bodies)
            '@typescript-eslint/prefer-for-of': 'error', // tslint: prefer-for-of
            '@typescript-eslint/array-type': ['error', { default: 'array-simple' }], // tslint: array-type
            '@typescript-eslint/explicit-member-accessibility': ['error', { // tslint: member-access
                overrides: { constructors: 'off' },
            }],
            '@typescript-eslint/member-ordering': ['error', { default: [ // tslint: member-ordering statics-first
                // Accessors are not listed, as tslint did not order them either.
                // Static fields have been grouped together, deviating from tslint.
                'public-static-field',
                'protected-static-field',
                'private-static-field',
                'public-static-method',
                'protected-static-method',
                'private-static-method',
                'public-instance-field',
                'protected-instance-field',
                'private-instance-field',
                'constructor',
                'public-instance-method',
                'protected-instance-method',
                'private-instance-method',
            ] }],
            '@typescript-eslint/no-shadow': ['error', { hoist: 'all' }], // tslint: no-shadowed-variable
            '@typescript-eslint/prefer-function-type': 'error', // tslint: callable-types
            '@typescript-eslint/unified-signatures': 'error', // tslint: unified-signatures
            '@typescript-eslint/no-explicit-any': 'off', // tslint: no-any is off in tslint:recommended
            '@typescript-eslint/ban-ts-comment': ['error', { 'ts-ignore': 'allow-with-description' }],
            '@typescript-eslint/naming-convention': ['error', { // tslint: variable-name, class-name
                selector: ['variable', 'parameter', 'parameterProperty', 'classProperty'],
                format: ['camelCase', 'UPPER_CASE'],
                leadingUnderscore: 'allow',
                custom: { regex: '^(any|number|string|boolean|undefined)$', match: false }, // ban-keywords
            }, {
                selector: 'typeLike',
                format: ['PascalCase'],
            }],
        },
    },
);
