/**
 * Unit tests for babel-plugin-wsx-state
 */

import { transformSync } from "@babel/core";
import babelPluginWSXState from "../babel-plugin-wsx-state";

describe("babel-plugin-wsx-state", () => {
    const transformCode = (code: string, originalSource?: string, debug: boolean = false) => {
        return transformSync(code, {
            filename: "Component.wsx",
            presets: [
                [
                    "@babel/preset-typescript",
                    {
                        isTSX: true,
                        allExtensions: true,
                    },
                ],
            ],
            plugins: [
                [
                    babelPluginWSXState,
                    {
                        originalSource: originalSource ?? code,
                        debug,
                    },
                ],
                [
                    "@babel/plugin-proposal-decorators",
                    {
                        version: "2023-05",
                        decoratorsBeforeExport: true,
                    },
                ],
                [
                    "@babel/plugin-proposal-class-properties",
                    {
                        loose: false,
                    },
                ],
                "@babel/plugin-transform-class-static-block",
            ],
        });
    };

    describe("@state decorator with initial values", () => {
        it("should transform @state with primitive initial value", () => {
            const code = `
import { WebComponent, state } from "@wsxjs/wsx-core";

export default class Counter extends WebComponent {
    @state private count = 0;

    render() {
        return <div>{this.count}</div>;
    }
}
`;

            const result = transformCode(code);
            expect(result).not.toBeNull();
            expect(result?.code).toBeDefined();
            expect(result?.code).toContain("useState");
            expect(result?.code).not.toContain("@state");
        });

        it("should transform @state with object initial value", () => {
            const code = `
import { WebComponent, state } from "@wsxjs/wsx-core";

export default class Counter extends WebComponent {
    @state private state = { count: 0 };

    render() {
        return <div>{this.state.count}</div>;
    }
}
`;

            const result = transformCode(code);
            expect(result).not.toBeNull();
            expect(result?.code).toBeDefined();
            expect(result?.code).toContain("reactive");
            expect(result?.code).not.toContain("@state");
        });

        it("should transform @state with array initial value", () => {
            const code = `
import { WebComponent, state } from "@wsxjs/wsx-core";

export default class TodoList extends WebComponent {
    @state private todos = [];

    render() {
        return <div>{this.todos.length}</div>;
    }
}
`;

            const result = transformCode(code);
            expect(result).not.toBeNull();
            expect(result?.code).toBeDefined();
            expect(result?.code).toContain("reactive");
            expect(result?.code).not.toContain("@state");
        });

        it("should throw error for @state with undefined initial value (treated as no initial value)", () => {
            const code = `
import { WebComponent, state } from "@wsxjs/wsx-core";

export default class Component extends WebComponent {
    @state private value = undefined;

    render() {
        return <div>{this.value}</div>;
    }
}
`;

            // undefined is treated as no initial value because we need a real value
            // to decide whether to use useState (primitive) or reactive (object/array)
            expect(() => {
                transformCode(code);
            }).toThrow(/@state decorator on property 'value' requires an initial value/);
        });
    });

    describe("@state decorator error handling", () => {
        it("should throw error when @state has no initial value (optional property)", () => {
            const code = `
import { WebComponent, state } from "@wsxjs/wsx-core";

export default class Component extends WebComponent {
    @state private count?;

    render() {
        return <div>{this.count}</div>;
    }
}
`;

            expect(() => {
                transformCode(code);
            }).toThrow(/@state decorator on property 'count' requires an initial value/);
        });

        it("should throw error when @state has no initial value (no value)", () => {
            const code = `
import { WebComponent, state } from "@wsxjs/wsx-core";

export default class Component extends WebComponent {
    @state private count;

    render() {
        return <div>{this.count}</div>;
    }
}
`;

            expect(() => {
                transformCode(code);
            }).toThrow(/@state decorator on property 'count' requires an initial value/);
        });

        it("should throw error with helpful message including examples", () => {
            const code = `
import { WebComponent, state } from "@wsxjs/wsx-core";

export default class Component extends WebComponent {
    @state private value?;

    render() {
        return <div>{this.value}</div>;
    }
}
`;

            try {
                transformCode(code);
                fail("Expected error to be thrown");
            } catch (error: unknown) {
                const errorMsg = error instanceof Error ? error.message : String(error);
                expect(errorMsg).toContain(
                    "@state decorator on property 'value' requires an initial value"
                );
                expect(errorMsg).toContain("Examples:");
                expect(errorMsg).toContain('@state private value = ""');
                expect(errorMsg).toContain("@state private value = 0");
                expect(errorMsg).toContain("@state private value = {}");
                expect(errorMsg).toContain("@state private value = []");
                expect(errorMsg).toContain("@state private value = undefined");
            }
        });

        it("should throw error explaining why initial value is required", () => {
            const code = `
import { WebComponent, state } from "@wsxjs/wsx-core";

export default class Component extends WebComponent {
    @state private count?;

    render() {
        return <div>{this.count}</div>;
    }
}
`;

            try {
                transformCode(code);
                fail("Expected error to be thrown");
            } catch (error: unknown) {
                // Check if error message contains explanation about needing a value
                // The message might come from source code check (newer) or decorator check (older)
                const errorMsg = error instanceof Error ? error.message : String(error);
                // The error message should contain the requirement for initial value
                // Note: property name in error is 'count' (from the code), not 'value'
                expect(errorMsg).toContain(
                    "@state decorator on property 'count' requires an initial value"
                );
            }
        });

        it("should throw error for multiple properties without initial values", () => {
            const code = `
import { WebComponent, state } from "@wsxjs/wsx-core";

export default class Component extends WebComponent {
    @state private count?;
    @state private name?;

    render() {
        return <div>{this.count} {this.name}</div>;
    }
}
`;

            expect(() => {
                transformCode(code);
            }).toThrow(/@state decorator on property 'count' requires an initial value/);
        });
    });

    describe("@state decorator with valid initial values", () => {
        it("should accept string initial value", () => {
            const code = `
import { WebComponent, state } from "@wsxjs/wsx-core";

export default class Component extends WebComponent {
    @state private name = "";

    render() {
        return <div>{this.name}</div>;
    }
}
`;

            const result = transformCode(code);
            expect(result).not.toBeNull();
            expect(result?.code).toBeDefined();
            expect(() => {
                transformCode(code);
            }).not.toThrow();
        });

        it("should accept number initial value", () => {
            const code = `
import { WebComponent, state } from "@wsxjs/wsx-core";

export default class Component extends WebComponent {
    @state private count = 0;

    render() {
        return <div>{this.count}</div>;
    }
}
`;

            expect(() => {
                transformCode(code);
            }).not.toThrow();
        });

        it("should accept object initial value", () => {
            const code = `
import { WebComponent, state } from "@wsxjs/wsx-core";

export default class Component extends WebComponent {
    @state private state = {};

    render() {
        return <div>{this.state}</div>;
    }
}
`;

            expect(() => {
                transformCode(code);
            }).not.toThrow();
        });

        it("should accept array initial value", () => {
            const code = `
import { WebComponent, state } from "@wsxjs/wsx-core";

export default class Component extends WebComponent {
    @state private items = [];

    render() {
        return <div>{this.items.length}</div>;
    }
}
`;

            expect(() => {
                transformCode(code);
            }).not.toThrow();
        });

        it("should throw error for explicitly undefined initial value (treated as no initial value)", () => {
            const code = `
import { WebComponent, state } from "@wsxjs/wsx-core";

export default class Component extends WebComponent {
    @state private value = undefined;

    render() {
        return <div>{this.value}</div>;
    }
}
`;

            // undefined is treated as no initial value because we need a real value
            // to decide whether to use useState (primitive) or reactive (object/array)
            expect(() => {
                transformCode(code);
            }).toThrow(/@state decorator on property 'value' requires an initial value/);
        });

        it("should throw error when the initial value is void", () => {
            const code = `
import { WebComponent, state } from "@wsxjs/wsx-core";

export default class Component extends WebComponent {
    @state private value = void 0;
    render() { return <div>{this.value}</div>; }
}
`;

            expect(() => transformCode(code)).toThrow(
                /@state decorator on property 'value' requires an initial value/
            );
        });
    });

    describe("debug and transformed source paths", () => {
        it("logs class, property, and call-expression decorator details in debug mode", () => {
            const info = jest.spyOn(console, "info").mockImplementation(() => undefined);
            const code = `
import { WebComponent, state } from "@wsxjs/wsx-core";

@state()
export default class Component extends WebComponent {
    @state() private count = 1;
    render() { return <div>{this.count}</div>; }
}
`;

            const result = transformCode(code, code, true);

            expect(result?.code).toContain("useState");
            expect(info).toHaveBeenCalledWith(expect.stringContaining("Class-level decorators"));
            expect(info).toHaveBeenCalledWith(expect.stringContaining("Decorator: state()"));
            info.mockRestore();
        });

        it("rejects an undefined transformed property decorated in the original source", () => {
            const error = jest.spyOn(console, "error").mockImplementation(() => undefined);
            const transformed = `
export default class Component {
    count = undefined;
}
`;
            const original = `
export default class Component {
    @state private count?;
}
`;

            expect(() => transformCode(transformed, original, true)).toThrow(
                /@state decorator on property 'count' requires an initial value/
            );
            expect(error).toHaveBeenCalledWith(
                expect.stringContaining("Found @state decorator in source for property 'count'")
            );
            error.mockRestore();
        });

        it("rejects a transformed property without an initializer found in source", () => {
            const source = `
export default class Component {
    @state private count;
}
`;

            expect(() =>
                transformCode("export default class Component { count = 1; }", source, true)
            ).toThrow(/@state decorator on property 'count' requires an initial value/);
        });

        it("keeps other decorators and recognizes an existing super call", () => {
            const code = `
import { WebComponent, state } from "@wsxjs/wsx-core";
function other() { return () => undefined; }
export default class Component extends WebComponent {
    constructor() { super(); }
    @other() @state() private count = 1;
    render() { return <div>{this.count}</div>; }
}
`;

            const result = transformCode(code, code, true);

            expect(result?.code).toContain("other()");
            expect(result?.code?.match(/super\(\)/g)).toHaveLength(1);
        });

        it("logs source fallback and missing source when Babel state has no options source", () => {
            const info = jest.spyOn(console, "info").mockImplementation(() => undefined);
            const warning = jest.spyOn(console, "warn").mockImplementation(() => undefined);
            const error = jest.spyOn(console, "error").mockImplementation(() => undefined);
            const enter = (babelPluginWSXState().visitor as any).Program.enter;

            enter({}, { opts: { debug: true }, file: { code: "source text" } });
            enter({}, { opts: { debug: true }, file: null });

            expect(info).toHaveBeenCalledWith(
                expect.stringContaining("Stored original source from file")
            );
            expect(warning).toHaveBeenCalledWith(
                expect.stringContaining("originalSource not found")
            );
            expect(error).toHaveBeenCalledWith(expect.stringContaining("state.file is undefined"));
            info.mockRestore();
            warning.mockRestore();
            error.mockRestore();
        });

        it("warns when debug mode has a count property but no source", () => {
            const warning = jest.spyOn(console, "warn").mockImplementation(() => undefined);
            const visitClass = (babelPluginWSXState().visitor as any).ClassDeclaration;
            visitClass(
                {
                    node: {
                        id: { name: "Component" },
                        body: {
                            body: [
                                {
                                    type: "ClassProperty",
                                    key: { type: "Identifier", name: "count" },
                                    value: { type: "NumericLiteral", value: 0 },
                                },
                            ],
                        },
                    },
                },
                { showDebugLogs: true }
            );

            expect(warning).toHaveBeenCalledWith(
                expect.stringContaining("originalSource not available for property 'count'")
            );
            warning.mockRestore();
        });

        it("logs anonymous class names in debug mode", () => {
            const info = jest.spyOn(console, "info").mockImplementation(() => undefined);
            const visitClass = (babelPluginWSXState().visitor as any).ClassDeclaration;
            visitClass(
                { node: { id: null, body: { body: [] } } },
                { showDebugLogs: true, originalSource: "" }
            );

            expect(info).toHaveBeenCalledWith(
                expect.stringContaining("Processing class anonymous")
            );
            info.mockRestore();
        });

        it("logs unrelated decorator expression shapes without treating them as state", () => {
            const info = jest.spyOn(console, "info").mockImplementation(() => undefined);
            const visitClass = (babelPluginWSXState().visitor as any).ClassDeclaration;
            visitClass(
                {
                    node: {
                        id: { name: "Component" },
                        body: {
                            body: [
                                {
                                    type: "ClassProperty",
                                    key: { type: "Identifier", name: "value" },
                                    value: { type: "NumericLiteral", value: 1 },
                                    decorators: [
                                        { expression: { type: "Identifier", name: "other" } },
                                        {
                                            expression: {
                                                type: "CallExpression",
                                                callee: { type: "Identifier", name: "other" },
                                            },
                                        },
                                        {
                                            expression: {
                                                type: "CallExpression",
                                                callee: { type: "MemberExpression" },
                                            },
                                        },
                                    ],
                                },
                            ],
                        },
                    },
                },
                { showDebugLogs: true, originalSource: "" }
            );

            expect(info).toHaveBeenCalledWith("    Decorator: other");
            expect(info).toHaveBeenCalledWith("    Decorator: other()");
            expect(info).toHaveBeenCalledWith("    Decorator: CallExpression");
            info.mockRestore();
        });

        it("reports decorator inspection errors with the member name", () => {
            const error = jest.spyOn(console, "error").mockImplementation(() => undefined);
            const visitClass = (babelPluginWSXState().visitor as any).ClassDeclaration;
            const decorators = new Proxy([{}], {
                get(target, property, receiver) {
                    if (property === "some") throw new Error("invalid decorators");
                    return Reflect.get(target, property, receiver);
                },
            });

            expect(() =>
                visitClass(
                    {
                        node: {
                            id: { name: "Component" },
                            body: {
                                body: [
                                    {
                                        type: "ClassProperty",
                                        key: { type: "Identifier", name: "value" },
                                        value: { type: "NumericLiteral", value: 1 },
                                        decorators,
                                    },
                                ],
                            },
                        },
                    },
                    { showDebugLogs: false, originalSource: "" }
                )
            ).toThrow("invalid decorators");

            expect(error).toHaveBeenCalledWith(
                expect.stringContaining("ERROR in hasStateDecorator check for value:")
            );
            error.mockRestore();
        });
    });
});
