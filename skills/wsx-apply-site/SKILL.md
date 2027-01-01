---
name: wsx-apply-site
description: "Add client-side routing to a WSXJS app with @wsxjs/wsx-router (wsx-router, wsx-view, History API). Use when: add router, routing, wsx-view, SPA routes, 404 route, navigation."
---

# Apply WSX Site (Router) Skill

Use this skill when the user wants multi-page navigation in a WSXJS single-page app.

## When to Use

- "Add routing"
- "Add a route for /about"
- "Add a 404 page"

## Steps

1. Add the package and install:

   ```bash
   pnpm add @wsxjs/wsx-router
   ```

2. Import it in the entry file or the root component:

   ```ts
   import "@wsxjs/wsx-router";
   import { RouterUtils } from "@wsxjs/wsx-router";
   ```

3. Declare routes in the root component `render()`. Put the wildcard route last:

   ```tsx
   <wsx-router>
     <wsx-view route="/" component="home-section"></wsx-view>
     <wsx-view route="/about" component="about-section"></wsx-view>
     <wsx-view route="/docs/*" component="doc-section"></wsx-view>
     <wsx-view route="*" component="not-found-section"></wsx-view>
   </wsx-router>
   ```

4. Navigate with `<wsx-link>` (attributes: `to`, `replace`, `active-class`, `exact`) or `RouterUtils.navigate(path)`. Do not trigger a full page load:

   ```tsx
   <wsx-link to="/about">About</wsx-link>
   ```

   ```ts
   RouterUtils.navigate("/about");
   ```

## Monorepo only

Skip when the package comes from npm. In a monorepo, point Vite at source:

```ts
// resolve.alias
{ find: "@wsxjs/wsx-router", replacement: path.resolve(__dirname, "path/to/wsx-router/src/index.ts") }
// optimizeDeps.exclude
"@wsxjs/wsx-router"
```

## Checklist

- [ ] Every `component` value is a registered custom element.
- [ ] The `route="*"` view is the last child.
- [ ] Links use `<wsx-link>` or `RouterUtils.navigate`, not plain `href`.
