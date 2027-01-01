import { RuleTester } from "@typescript-eslint/rule-tester";
import { noDuplicateKeys } from "../no-duplicate-keys";

const ruleTester = new RuleTester({
    parser: "@typescript-eslint/parser",
    parserOptions: {
        ecmaVersion: 2020,
        sourceType: "module",
        ecmaFeatures: { jsx: true },
    },
});

ruleTester.run("no-duplicate-keys", noDuplicateKeys, {
    valid: [
        `function View() { return <section><A key="same" /><A key="same" /></section>; }`,
        `function View() { return <><A key={itemId} /><B key={otherId} /></>; }`,
        `function View() { return <><A key={dynamic + suffix} /><B /></>; }`,
        `const view = <A key="outside-function" />;`,
        `function View() { return <><A key /><B key={null} /></>; }`,
    ],
    invalid: [
        {
            code: `function View() { return <><A key="same" /><B key="same" /></>; }`,
            errors: [{ messageId: "duplicateKey" }],
        },
        {
            code: "function View() { return <><A key={`prefix-${item}`} /><B key={`prefix-${other}`} /></>; }",
            errors: [{ messageId: "duplicateKey" }],
        },
    ],
});
