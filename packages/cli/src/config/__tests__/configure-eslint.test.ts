import { afterEach, describe, expect, it } from "@jest/globals";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { configureESLint } from "../configure-eslint.js";

describe("configureESLint", () => {
    let projectRoot: string;

    afterEach(() => {
        if (projectRoot) rmSync(projectRoot, { recursive: true, force: true });
    });

    it("creates a Flat Config when no ESLint config exists", async () => {
        projectRoot = mkdtempSync(join(tmpdir(), "wsx-cli-eslint-"));

        const result = await configureESLint(projectRoot);

        expect(result).toMatchObject({ success: true, created: true });
        expect(readFileSync(join(projectRoot, "eslint.config.mjs"), "utf-8")).toContain(
            "@wsxjs/eslint-plugin-wsx"
        );
    });

    it("adds the WSX plugin to an existing Flat Config", async () => {
        projectRoot = mkdtempSync(join(tmpdir(), "wsx-cli-eslint-"));
        const configPath = join(projectRoot, "eslint.config.mjs");
        writeFileSync(
            configPath,
            'import base from "base";\nexport default [{ files: ["src/*.ts"] }];'
        );

        const result = await configureESLint(projectRoot);
        const output = readFileSync(configPath, "utf-8");

        expect(result).toMatchObject({ success: true, created: false });
        expect(output).toContain('import wsxPlugin from "@wsxjs/eslint-plugin-wsx";');
        expect(output).toContain("plugins: { wsx: wsxPlugin }");
        expect(output).toContain('"wsx/require-jsx-import-source": "error"');
    });

    it("does not rewrite a Flat Config that already uses the WSX plugin", async () => {
        projectRoot = mkdtempSync(join(tmpdir(), "wsx-cli-eslint-"));
        const configPath = join(projectRoot, "eslint.config.js");
        const content =
            'import wsxPlugin from "@wsxjs/eslint-plugin-wsx"; export default [{ plugins: { wsx: wsxPlugin } }];';
        writeFileSync(configPath, content);

        const result = await configureESLint(projectRoot);

        expect(result.message).toBe("eslint.config 已包含 WSX 插件");
        expect(readFileSync(configPath, "utf-8")).toBe(content);
    });

    it("adds a default Flat Config when the existing export has no file block", async () => {
        projectRoot = mkdtempSync(join(tmpdir(), "wsx-cli-eslint-"));
        const configPath = join(projectRoot, "eslint.config.js");
        writeFileSync(configPath, "export default [];\n");

        await configureESLint(projectRoot);
        const output = readFileSync(configPath, "utf-8");

        expect(output).toContain('files: ["**/*.{ts,tsx,js,jsx,wsx}"]');
        expect(output).toContain("plugins: { wsx: wsxPlugin }");
    });

    it("returns an error when an existing Flat Config cannot be read", async () => {
        projectRoot = mkdtempSync(join(tmpdir(), "wsx-cli-eslint-"));
        mkdirSync(join(projectRoot, "eslint.config.js"));

        const result = await configureESLint(projectRoot);

        expect(result.success).toBe(false);
        expect(result.message).toContain("无法读取/更新 eslint.config");
    });

    it("recognizes existing legacy configuration with the WSX plugin", async () => {
        projectRoot = mkdtempSync(join(tmpdir(), "wsx-cli-eslint-"));
        const configPath = join(projectRoot, ".eslintrc.json");
        writeFileSync(configPath, '{"plugins":["@wsxjs/wsx"]}');

        const result = await configureESLint(projectRoot);

        expect(result.success).toBe(true);
        expect(result.message).toBe(".eslintrc 已包含 WSX 插件");
    });

    it("reports unsupported legacy configuration without the WSX plugin", async () => {
        projectRoot = mkdtempSync(join(tmpdir(), "wsx-cli-eslint-"));
        writeFileSync(join(projectRoot, ".eslintrc.js"), "module.exports = {};\n");

        const result = await configureESLint(projectRoot);

        expect(result.success).toBe(false);
        expect(result.message).toContain("建议迁移到 Flat Config");
        expect(existsSync(join(projectRoot, ".eslintrc.js"))).toBe(true);
    });

    it("creates a legacy config when flat config is explicitly disabled", async () => {
        projectRoot = mkdtempSync(join(tmpdir(), "wsx-cli-eslint-"));

        const result = await configureESLint(projectRoot, { useFlatConfig: false });

        expect(result).toMatchObject({ success: true, created: true });
        expect(readFileSync(join(projectRoot, ".eslintrc.js"), "utf-8")).toContain(
            'plugins: ["@wsxjs/wsx"]'
        );
    });
});
