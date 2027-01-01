---
name: wsx-apply-components
description: "Add @wsxjs/wsx-base-components (button, dropdown, combobox, language-switcher and more) to a WSXJS project. Use when: add base components, wsx-button, wsx-dropdown, wsx-combobox, wsx-language-switcher, base UI."
---

# Apply WSX Base Components Skill

Use this skill when the user wants ready-made WSX UI elements in a WSXJS project.

## When to Use

- "Add base components"
- "Use wsx-button / wsx-dropdown / wsx-combobox / wsx-language-switcher"

Do not use it to build a custom component from scratch.

## Steps

1. Add the package and install:

   ```bash
   pnpm add @wsxjs/wsx-base-components
   ```

2. Import it once in the entry file or the root layout. The import registers the custom elements:

   ```ts
   import "@wsxjs/wsx-base-components";
   ```

3. Use the tags. Available elements: `wsx-button`, `wsx-button-group`, `wsx-dropdown`, `wsx-combobox`, `wsx-language-switcher`, `wsx-theme-switcher`, `wsx-code-block`, `wsx-color-picker`, `wsx-svg-icon`, `wsx-responsive-nav`.

   ```tsx
   <wsx-button variant="primary" size="md">Save</wsx-button>
   <wsx-language-switcher />
   ```

   `wsx-button` attributes: `variant` (`primary` | `danger` | `flat` | `dashed` | `text`), `size` (`xxxs` to `xl`), `disabled`, `loading`, `icon`, `href`, `type`.

   `wsx-dropdown` takes data by property, not attribute. Set it after the element exists:

   ```ts
   const dd = document.querySelector("wsx-dropdown") as any;
   dd.options = [{ value: "a", label: "A" }];
   dd.value = "a";
   ```

   Read each component source in `node_modules/@wsxjs/wsx-base-components` for the full attribute list before use. There is no `wsx-card`.

## Checklist

- [ ] `@wsxjs/wsx-base-components` is in `dependencies`.
- [ ] The import runs before the first render.
- [ ] Components sit inside `<wsx-branding>` if the project uses `@wsxjs/wsx-theme` (see `wsx-apply-theme`).
