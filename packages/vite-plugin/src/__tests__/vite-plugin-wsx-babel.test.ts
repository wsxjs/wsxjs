import { afterEach, describe, expect, it, jest } from "@jest/globals";
import * as esbuild from "esbuild";
import { mkdtempSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { vitePluginWSXWithBabel } from "../vite-plugin-wsx-babel";

jest.mock("esbuild", () => {
    const actual = jest.requireActual("esbuild") as typeof import("esbuild");
    return { ...actual, transform: jest.fn(actual.transform) };
});

describe("vitePluginWSXWithBabel", () => {
    let projectRoot: string;

    afterEach(() => {
        if (projectRoot) rmSync(projectRoot, { recursive: true, force: true });
        jest.restoreAllMocks();
    });

    it("ignores files outside configured WSX extensions", async () => {
        const plugin = vitePluginWSXWithBabel();

        await expect(plugin.transform?.("const value = 1", "/src/file.ts")).resolves.toBeNull();
    });

    it("transforms a WSX file and inserts JSX imports", async () => {
        const plugin = vitePluginWSXWithBabel();

        const result = await plugin.transform?.(
            "export default class Component { render() { return <div />; } }",
            "/src/Component.wsx"
        );

        expect(result?.code).toContain("@wsxjs/wsx-core");
        expect(result?.code).toContain("h(");
        expect(result?.map).toBeNull();
    });

    it("uses custom extension and JSX factory options", async () => {
        const plugin = vitePluginWSXWithBabel({
            extensions: [".view"],
            jsxFactory: "createElement",
            jsxFragment: "FragmentNode",
        });

        const result = await plugin.transform?.(
            "export default class Component { render() { return <div />; } }",
            "/src/Component.view"
        );

        expect(result?.code).toContain("createElement(");
        expect(result?.code).toContain("@wsxjs/wsx-core");
    });

    it("handles a matching extension that cannot be recovered by find", async () => {
        const extensions = new Proxy([".wsx"], {
            get(target, property, receiver) {
                if (property === "some") return () => true;
                if (property === "find") return () => undefined;
                return Reflect.get(target, property, receiver);
            },
        });
        const plugin = vitePluginWSXWithBabel({ extensions });

        const result = await plugin.transform?.("export const value = 1;", "/src/Probe.wsx");

        expect(result?.code).toContain("value = 1");
    });

    it("keeps an existing core JSX import", async () => {
        const plugin = vitePluginWSXWithBabel();
        const source =
            'import { h, Fragment } from "@wsxjs/wsx-core"; export default class Component { render() { return <div />; } }';

        const result = await plugin.transform?.(source, "/src/Component.wsx");

        expect(result?.code?.match(/from "@wsxjs\/wsx-core"/g)).toHaveLength(1);
    });

    it("leaves an existing core import without JSX factories unchanged", async () => {
        const plugin = vitePluginWSXWithBabel();
        const source =
            'import { WebComponent } from "@wsxjs/wsx-core"; export class Component extends WebComponent {}';

        const result = await plugin.transform?.(source, "/src/Component.wsx");

        expect(result?.code).toContain("WebComponent");
    });

    it("injects an existing component stylesheet", async () => {
        projectRoot = mkdtempSync(join(tmpdir(), "wsx-vite-plugin-"));
        writeFileSync(join(projectRoot, "Card.css"), ".card { color: red; }");
        const plugin = vitePluginWSXWithBabel();

        const result = await plugin.transform?.(
            "export default class Card { render() { return <div />; } }",
            join(projectRoot, "Card.wsx")
        );

        expect(result?.code).toContain("Card.css?inline");
        expect(result?.code).toContain("_autoStyles");
    });

    it("does not check for styles when auto style injection is disabled", async () => {
        projectRoot = mkdtempSync(join(tmpdir(), "wsx-vite-plugin-"));
        writeFileSync(join(projectRoot, "Component.css"), ".component { color: red; }");
        const plugin = vitePluginWSXWithBabel({ autoStyleInjection: false });

        const result = await plugin.transform?.(
            "export default class Component { render() { return <div />; } }",
            join(projectRoot, "Component.wsx")
        );

        expect(result?.code).not.toContain("Component.css?inline");
        expect(result?.code).not.toContain("_autoStyles");
    });

    it("reports when Babel returns no code", async () => {
        const plugin = vitePluginWSXWithBabel();

        await expect(plugin.transform?.("", "/src/Empty.wsx")).rejects.toThrow(
            "Babel transform returned no code for /src/Empty.wsx"
        );
    });

    it("logs and rethrows esbuild transform failures", async () => {
        const transform = jest.mocked(esbuild.transform);
        transform.mockClear().mockRejectedValue(new Error("bad JSX"));
        const error = jest.spyOn(console, "error").mockImplementation(() => undefined);
        const plugin = vitePluginWSXWithBabel();

        await expect(
            plugin.transform?.("export default class Component {}", "/src/Component.wsx")
        ).rejects.toThrow("bad JSX");

        expect(transform).toHaveBeenCalledTimes(1);
        expect(error).toHaveBeenCalledWith(
            "[WSX Plugin Babel] Transform error for /src/Component.wsx:",
            expect.any(Error)
        );
    });
});
