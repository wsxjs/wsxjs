/**
 * Tests for reactive-state-usage rule
 */

import { RuleTester } from "@typescript-eslint/rule-tester";
import { reactiveStateUsage } from "../reactive-state-usage";

const ruleTester = new RuleTester({
    parser: "@typescript-eslint/parser",
    parserOptions: {
        ecmaVersion: 2020,
        sourceType: "module",
        ecmaFeatures: {
            jsx: true,
        },
    },
});

ruleTester.run("reactive-state-usage", reactiveStateUsage, {
    valid: [
        {
            code: `
                import { state as reactiveState } from "@wsxjs/wsx-core";
                import * as wsx from "@wsxjs/wsx-core";
                export class DetailedComponent {
                    @reactiveState private count = 0;
                    @wsx.state private ready = false;
                    @reactiveState private value = 1;
                    [dynamicKey] = 2;
                    constructor() { this.value = 2; }
                    update(key: string) {
                        this.count = 3;
                        this.value = 4;
                        this[key] = 5;
                        this.value++;
                        this[key]++;
                    }
                }
                outside = 1;
                outside++;
            `,
        },
        {
            code: `
                export class MyComponent extends WebComponent {
                    @state private count = 0;
                    constructor() {
                        super();
                        this.count = 1; // constructor assignment is valid
                    }
                    increment() {
                        this.count++; // state variable update is valid
                    }
                }
            `,
        },
        {
            code: `
                export class MyComponent extends WebComponent {
                    private regularField = "hello";
                    constructor() {
                        super();
                        this.regularField = "world"; // constructor assignment is valid
                    }
                    // No updates to regularField outside constructor
                }
            `,
        },
    ],
    invalid: [
        {
            code: `
                import { state as reactiveState } from "@wsxjs/wsx-core";
                export class DecoratedComponent {
                    @reactiveState count = 0;
                    private value = 1;
                    update() { this.value = 2; this.value++; }
                }
            `,
            errors: [
                { messageId: "directPropertyAssignment", data: { propertyName: "value" } },
                { messageId: "directPropertyAssignment", data: { propertyName: "value" } },
            ],
        },
        {
            code: `
                export class MyComponent extends WebComponent {
                    private count = 0; // Not decorated with @state
                    increment() {
                        this.count = this.count + 1; // Warning: direct assignment outside constructor
                    }
                }
            `,
            errors: [
                {
                    messageId: "directPropertyAssignment",
                    data: { propertyName: "count" },
                },
            ],
        },
        {
            code: `
                export class MyComponent extends WebComponent {
                    private count = 0; // Not decorated with @state
                    increment() {
                        this.count++; // Warning: direct update outside constructor
                    }
                }
            `,
            errors: [
                {
                    messageId: "directPropertyAssignment",
                    data: { propertyName: "count" },
                },
            ],
        },
    ],
});
