import { RuleTester } from "@typescript-eslint/rule-tester";
import { noInnerHTML } from "../no-inner-html";

const ruleTester = new RuleTester({
    parser: "@typescript-eslint/parser",
    parserOptions: { ecmaVersion: 2020, sourceType: "module" },
});

ruleTester.run("no-inner-html", noInnerHTML, {
    valid: [
        `element.textContent = "safe";`,
        `element["innerHTML"] = "ignored by member check";`,
        `const html = element["innerHTML"];`,
        `innerHTML = "not a member assignment";`,
    ],
    invalid: [
        {
            code: `element.innerHTML = "<b>unsafe</b>";`,
            errors: [{ messageId: "noInnerHTML" }],
        },
        {
            code: `const html = element.innerHTML;`,
            errors: [{ messageId: "noInnerHTML" }],
        },
        {
            code: `element.innerHTML += "more";`,
            errors: [{ messageId: "noInnerHTML" }],
        },
    ],
});
