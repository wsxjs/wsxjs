import { RuleTester } from "@typescript-eslint/rule-tester";
import { lifecycleMustCallSuper } from "../lifecycle-must-call-super";

const ruleTester = new RuleTester({
    parser: "@typescript-eslint/parser",
    parserOptions: { ecmaVersion: 2020, sourceType: "module" },
});

ruleTester.run("lifecycle-must-call-super", lifecycleMustCallSuper, {
    valid: [
        `class Component extends Base { protected onConnected() { super.onConnected(); } }`,
        `class Component extends Base { protected onDisconnected() { if (ready) super.onDisconnected(); } }`,
        `class Component extends Base { protected onRendered() { try { work(); } finally { super.onRendered(); } } }`,
        `class Component extends Base { private onConnected() {} protected customHook() {} }`,
    ],
    invalid: [
        {
            code: `class Component extends Base { protected onConnected() { initialize(); } }`,
            errors: [{ messageId: "mustCallSuper", data: { methodName: "onConnected" } }],
        },
        {
            code: `class Component extends Base { protected onDisconnected() {} }`,
            errors: [{ messageId: "mustCallSuper", data: { methodName: "onDisconnected" } }],
        },
        {
            code: `class Component extends Base { protected onRendered() { const value = () => work(); } }`,
            errors: [{ messageId: "mustCallSuper", data: { methodName: "onRendered" } }],
        },
    ],
});
