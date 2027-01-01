import { updateChildren } from "../utils/element-update";
import { markElement } from "../utils/element-marking";

/**
 * Keys in `before`/`after` become keyed elements that are reused across renders;
 * keys in `textKeys` are rendered as plain string children.
 */
function render(before: string[], after: string[], textKeys = ""): string[] {
    const pool = new Map<string, HTMLElement>();
    const toChild = (key: string) => {
        if (textKeys.includes(key)) return key;
        let element = pool.get(key);
        if (!element) {
            element = document.createElement("div");
            element.textContent = key;
            markElement(element, key);
            pool.set(key, element);
        }
        return element;
    };

    const parent = document.createElement("div");
    markElement(parent, "parent");
    const oldChildren = before.map(toChild);
    for (const child of oldChildren) {
        if (typeof child === "string") {
            const text = document.createTextNode(child) as Text & { __wsxManaged?: boolean };
            text.__wsxManaged = true;
            parent.appendChild(text);
        } else {
            parent.appendChild(child);
        }
    }

    updateChildren(parent, oldChildren, after.map(toChild));
    return Array.from(parent.childNodes, (node) => node.textContent ?? "");
}

describe("keyed child reorder", () => {
    test.each([
        ["reused node moves to the front", "ha", "af", ""],
        ["reused tail becomes the head", "abcde", "defghij", ""],
        ["reused node lands after new ones", "abc", "xycab", ""],
        ["text follows a moved element", "de", "eb", "b"],
    ])("%s", (_name, before, after, textKeys) => {
        expect(render([...before], [...after], textKeys)).toEqual([...after]);
    });

    test.each([
        ["keyed elements", ""],
        ["keyed elements mixed with text", "ab"],
    ])("matches the new list for random updates of %s", (_name, textKeys) => {
        let seed = 7;
        const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
        const list = () => {
            const keys = [..."abcdefgh"];
            return Array.from({ length: random(7) }, () => keys.splice(random(keys.length), 1)[0]);
        };

        for (let run = 0; run < 2000; run++) {
            const before = list();
            const after = list();
            expect({ before, after, dom: render(before, after, textKeys) }).toEqual({
                before,
                after,
                dom: after,
            });
        }
    });
});
