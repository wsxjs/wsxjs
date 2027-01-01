import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "fs";
import inquirer from "inquirer";
import { render } from "ink";
import { tmpdir } from "os";
import { join } from "path";
import type { InitUIProps } from "../../ui/InitUI.js";
import { initWSX } from "../init.js";

jest.mock("inquirer", () => ({
    __esModule: true,
    default: { prompt: jest.fn() },
}));

jest.mock("react", () => ({
    __esModule: true,
    default: { createElement: (_type: unknown, props: unknown) => ({ props }) },
}));

jest.mock("../../ui/InitUI.js", () => ({ InitUI: () => null }));

describe("initWSX", () => {
    let projectRoot: string;
    let originalCwd: string;
    let log: jest.SpiedFunction<typeof console.log>;

    afterEach(() => {
        process.chdir(originalCwd);
        rmSync(projectRoot, { recursive: true, force: true });
        log.mockRestore();
        jest.mocked(render).mockReset();
        jest.mocked(inquirer.prompt).mockReset();
    });

    function renderAndRunSteps() {
        jest.mocked(render).mockImplementation((element) => {
            const { configSteps, onComplete } = element.props as unknown as InitUIProps;
            void (async () => {
                for (const step of configSteps) {
                    if (!step.skip) await step.execute();
                }
                onComplete();
            })();
            return { unmount: jest.fn() } as ReturnType<typeof render>;
        });
    }

    function createProject() {
        originalCwd = process.cwd();
        projectRoot = mkdtempSync(join(tmpdir(), "wsx-cli-init-"));
        process.chdir(projectRoot);
        log = jest.spyOn(console, "log").mockImplementation(() => undefined);
        renderAndRunSteps();
    }

    it("creates TypeScript, Vite, ESLint, and WSX type files without prompts", async () => {
        createProject();

        await initWSX({ interactive: false });

        expect(existsSync(join(projectRoot, "tsconfig.json"))).toBe(true);
        expect(existsSync(join(projectRoot, "vite.config.ts"))).toBe(true);
        expect(existsSync(join(projectRoot, "eslint.config.mjs"))).toBe(true);
        expect(existsSync(join(projectRoot, "src", "types", "wsx.d.ts"))).toBe(true);
        expect(log.mock.calls.flat().join(" ")).toContain("配置完成摘要");
    });

    it("applies interactive answers and skips selected configuration steps", async () => {
        createProject();
        jest.mocked(inquirer.prompt).mockResolvedValue({
            useDecorators: false,
            useTsconfigPackage: true,
            configureTsconfig: true,
            configureVite: true,
            configureEslint: false,
            generateTypes: true,
        } as never);

        await initWSX();

        const tsconfig = JSON.parse(readFileSync(join(projectRoot, "tsconfig.json"), "utf-8"));
        expect(tsconfig.extends).toBe("@wsxjs/wsx-tsconfig/tsconfig.base.json");
        expect(existsSync(join(projectRoot, "vite.config.ts"))).toBe(true);
        expect(existsSync(join(projectRoot, "eslint.config.mjs"))).toBe(false);
        expect(existsSync(join(projectRoot, "src", "types", "wsx.d.ts"))).toBe(true);
        expect(inquirer.prompt).toHaveBeenCalledTimes(1);
    });

    it("leaves files untouched when every setup step is skipped", async () => {
        createProject();

        await initWSX({
            interactive: false,
            skipTsconfig: true,
            skipVite: true,
            skipEslint: true,
            skipTypes: true,
        });

        expect(existsSync(join(projectRoot, "tsconfig.json"))).toBe(false);
        expect(existsSync(join(projectRoot, "vite.config.ts"))).toBe(false);
        expect(existsSync(join(projectRoot, "eslint.config.mjs"))).toBe(false);
        expect(existsSync(join(projectRoot, "src", "types", "wsx.d.ts"))).toBe(false);
    });

    it("keeps existing WSX type declarations", async () => {
        createProject();
        const typePath = join(projectRoot, "src", "types", "wsx.d.ts");
        mkdirSync(join(projectRoot, "src", "types"), { recursive: true });
        writeFileSync(typePath, "existing declaration");

        await initWSX({ interactive: false, skipTsconfig: true, skipVite: true, skipEslint: true });

        expect(readFileSync(typePath, "utf-8")).toBe("existing declaration");
    });
});
