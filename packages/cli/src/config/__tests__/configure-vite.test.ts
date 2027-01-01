import { afterEach, describe, expect, it } from "@jest/globals";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { configureVite } from "../configure-vite.js";

describe("configureVite", () => {
    let projectRoot: string;

    afterEach(() => {
        if (projectRoot) rmSync(projectRoot, { recursive: true, force: true });
    });

    it("creates a TypeScript Vite config when none exists", async () => {
        projectRoot = mkdtempSync(join(tmpdir(), "wsx-cli-vite-"));

        const result = await configureVite(projectRoot);

        expect(result).toMatchObject({ success: true, created: true });
        expect(readFileSync(join(projectRoot, "vite.config.ts"), "utf-8")).toContain("wsx()");
    });

    it("adds WSX imports and plugin to an existing plugins array", async () => {
        projectRoot = mkdtempSync(join(tmpdir(), "wsx-cli-vite-"));
        const configPath = join(projectRoot, "vite.config.js");
        writeFileSync(
            configPath,
            'import { defineConfig } from "vite";\nexport default defineConfig({ plugins: [] });'
        );

        const result = await configureVite(projectRoot);
        const output = readFileSync(configPath, "utf-8");

        expect(result).toMatchObject({ success: true, created: false });
        expect(output).toContain('import { wsx } from "@wsxjs/wsx-vite-plugin";');
        expect(output).toContain("plugins: [\n        wsx(),");
    });

    it("adds defineConfig and WSX plugin imports when the file has no imports", async () => {
        projectRoot = mkdtempSync(join(tmpdir(), "wsx-cli-vite-"));
        const configPath = join(projectRoot, "vite.config.mts");
        writeFileSync(configPath, "export default {};\n");

        await configureVite(projectRoot);
        const output = readFileSync(configPath, "utf-8");

        expect(output).toContain('import { defineConfig } from "vite";');
        expect(output).toContain('import { wsx } from "@wsxjs/wsx-vite-plugin";');
    });

    it("adds a plugins property to an existing defineConfig call", async () => {
        projectRoot = mkdtempSync(join(tmpdir(), "wsx-cli-vite-"));
        const configPath = join(projectRoot, "vite.config.mjs");
        writeFileSync(
            configPath,
            'import { defineConfig } from "vite";\nexport default defineConfig({});'
        );

        await configureVite(projectRoot);
        const output = readFileSync(configPath, "utf-8");

        expect(output).toContain("plugins: [wsx()]");
    });

    it("does not rewrite a config that already uses the WSX plugin", async () => {
        projectRoot = mkdtempSync(join(tmpdir(), "wsx-cli-vite-"));
        const configPath = join(projectRoot, "vite.config.ts");
        const content =
            'import { wsx } from "@wsxjs/wsx-vite-plugin"; export default { plugins: [wsx()] };';
        writeFileSync(configPath, content);

        const result = await configureVite(projectRoot);

        expect(result.message).toBe("vite.config 已包含 WSX 插件");
        expect(readFileSync(configPath, "utf-8")).toBe(content);
    });

    it("returns an error when the existing Vite config cannot be read", async () => {
        projectRoot = mkdtempSync(join(tmpdir(), "wsx-cli-vite-"));
        mkdirSync(join(projectRoot, "vite.config.ts"));

        const result = await configureVite(projectRoot);

        expect(result.success).toBe(false);
        expect(result.message).toContain("无法读取/更新 vite.config");
    });
});
