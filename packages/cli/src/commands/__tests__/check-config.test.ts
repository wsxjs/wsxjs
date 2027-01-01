import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { checkConfig, displayCheckResults } from "../check-config.js";

jest.mock("chalk", () => {
    const identity = (value: string) => value;
    const nested = Object.assign(identity, { bold: identity });
    return {
        __esModule: true,
        default: {
            blue: nested,
            bold: identity,
            gray: identity,
            green: identity,
            red: identity,
            yellow: nested,
        },
    };
});

describe("checkConfig", () => {
    let projectRoot: string;

    afterEach(() => {
        if (projectRoot) rmSync(projectRoot, { recursive: true, force: true });
    });

    it("reports missing WSX types and TypeScript config", async () => {
        projectRoot = mkdtempSync(join(tmpdir(), "wsx-cli-check-"));

        const result = await checkConfig(projectRoot);

        expect(result.hasWsxTypes).toBe(false);
        expect(result.hasTsConfig).toBe(false);
        expect(result.hasViteConfig).toBe(false);
        expect(result.issues).toContain("Missing src/types/wsx.d.ts");
        expect(result.issues).toContain("Missing tsconfig.json");
        expect(result.suggestions).toContain(
            "Recommended: Create vite.config.ts with @wsxjs/wsx-vite-plugin"
        );
    });

    it("accepts valid WSX, TypeScript, and Vite configuration", async () => {
        projectRoot = mkdtempSync(join(tmpdir(), "wsx-cli-check-"));
        mkdirSync(join(projectRoot, "src", "types"), { recursive: true });
        writeFileSync(join(projectRoot, "src", "types", "wsx.d.ts"), "declare module '*.wsx';");
        writeFileSync(
            join(projectRoot, "tsconfig.json"),
            JSON.stringify({
                compilerOptions: {
                    jsx: "react-jsx",
                    jsxImportSource: "@wsxjs/wsx-core",
                    experimentalDecorators: true,
                    useDefineForClassFields: false,
                },
            })
        );
        writeFileSync(
            join(projectRoot, "vite.config.ts"),
            'import { wsx } from "@wsxjs/wsx-vite-plugin"; export default { plugins: [wsx()] };'
        );

        const result = await checkConfig(projectRoot);

        expect(result).toMatchObject({
            hasWsxTypes: true,
            hasTsConfig: true,
            hasViteConfig: true,
            tsConfigValid: true,
            viteConfigValid: true,
            issues: [],
            suggestions: [],
        });
    });

    it("reports invalid TypeScript and missing Vite plugin settings", async () => {
        projectRoot = mkdtempSync(join(tmpdir(), "wsx-cli-check-"));
        mkdirSync(join(projectRoot, "src", "types"), { recursive: true });
        writeFileSync(join(projectRoot, "src", "types", "wsx.d.ts"), "declare module '*.wsx';");
        writeFileSync(join(projectRoot, "tsconfig.json"), "invalid json");
        writeFileSync(join(projectRoot, "vite.config.mjs"), "export default {};");

        const result = await checkConfig(projectRoot);

        expect(result.tsConfigValid).toBe(false);
        expect(result.viteConfigValid).toBe(false);
        expect(result.issues).toContain("tsconfig.json: Invalid JSON format");
        expect(result.issues).toContain("vite.config: Missing @wsxjs/wsx-vite-plugin");
    });

    it("reports unreadable Vite configuration", async () => {
        projectRoot = mkdtempSync(join(tmpdir(), "wsx-cli-check-"));
        mkdirSync(join(projectRoot, "vite.config.ts"));

        const result = await checkConfig(projectRoot);

        expect(result.hasViteConfig).toBe(true);
        expect(result.viteConfigValid).toBe(false);
        expect(result.issues).toContain("vite.config: Unable to read file");
    });
});

describe("displayCheckResults", () => {
    it("prints a success summary when there are no issues", async () => {
        const log = jest.spyOn(console, "log").mockImplementation(() => undefined);

        await displayCheckResults({
            hasWsxTypes: true,
            hasTsConfig: true,
            hasViteConfig: true,
            tsConfigValid: true,
            viteConfigValid: true,
            issues: [],
            suggestions: [],
        });

        expect(log.mock.calls.flat().join(" ")).toContain("All checks passed!");
        log.mockRestore();
    });

    it("prints issues and suggestions when configuration needs changes", async () => {
        const log = jest.spyOn(console, "log").mockImplementation(() => undefined);

        await displayCheckResults({
            hasWsxTypes: false,
            hasTsConfig: false,
            hasViteConfig: false,
            tsConfigValid: false,
            viteConfigValid: false,
            issues: ["Missing tsconfig.json"],
            suggestions: ["Create a tsconfig.json"],
        });

        expect(log.mock.calls.flat().join(" ")).toContain("Missing tsconfig.json");
        expect(log.mock.calls.flat().join(" ")).toContain("Create a tsconfig.json");
        log.mockRestore();
    });
});
