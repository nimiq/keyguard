// ESLint configuration for the Keyguard client, replacing the former tslint configuration (tslint:recommended with
// our overrides). Rules marked "tslint:" correspond to the equivalent tslint rule.
import eslint from '@eslint/js';
import stylistic from '@stylistic/eslint-plugin';
import tseslint from 'typescript-eslint';

export default tseslint.config(
    {
        ignores: ['build/', 'dist/', 'types/'],
    },
    {
        files: ['src/**/*.ts'],
        extends: [
            eslint.configs.recommended,
            tseslint.configs.recommended,
        ],
        plugins: {
            '@stylistic': stylistic,
        },
        rules: {
            // Formatting
            '@stylistic/quotes': ['error', 'single'], // tslint: quotemark
            '@stylistic/no-tabs': 'error', // tslint: indent (tslint only enforced spaces, not the indentation depth)
            '@stylistic/max-len': ['error', { code: 120, ignoreUrls: true }], // tslint: max-line-length
            '@stylistic/semi': ['error', 'always'], // tslint: semicolon
            '@stylistic/comma-dangle': ['error', 'always-multiline'], // tslint: trailing-comma
            '@stylistic/eol-last': 'error', // tslint: eofline
            '@stylistic/no-trailing-spaces': 'error', // tslint: no-trailing-whitespace
            '@stylistic/no-multiple-empty-lines': ['error', { max: 1 }], // tslint: no-consecutive-blank-lines
            '@stylistic/brace-style': ['error', '1tbs', { allowSingleLine: true }], // tslint: one-line
            '@stylistic/spaced-comment': ['error', 'always', { markers: ['/'] }], // tslint: comment-format
            '@stylistic/new-parens': 'error', // tslint: new-parens
            '@stylistic/type-annotation-spacing': 'error', // tslint: typedef-whitespace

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
            '@typescript-eslint/array-type': ['error', { default: 'array-simple' }], // tslint: array-type
            '@typescript-eslint/explicit-member-accessibility': ['error', { // tslint: member-access
                overrides: { constructors: 'off' },
            }],
            '@typescript-eslint/member-ordering': ['error', { default: [ // tslint: member-ordering statics-first
                // Accessors are not listed, as tslint did not order them either.
                'static-method',
                'static-field',
                'instance-field',
                'constructor',
                'instance-method',
            ] }],
            '@typescript-eslint/no-shadow': 'error', // tslint: no-shadowed-variable
            '@typescript-eslint/prefer-function-type': 'error', // tslint: callable-types
            '@typescript-eslint/unified-signatures': 'error', // tslint: unified-signatures
            '@typescript-eslint/no-explicit-any': 'off', // tslint: no-any is off in tslint:recommended
            '@typescript-eslint/ban-ts-comment': ['error', { 'ts-ignore': 'allow-with-description' }],
            '@typescript-eslint/naming-convention': ['error', { // tslint: variable-name, class-name
                selector: 'variable',
                format: ['camelCase', 'UPPER_CASE'],
                leadingUnderscore: 'allow',
            }, {
                selector: 'typeLike',
                format: ['PascalCase'],
            }],
        },
    },
);
