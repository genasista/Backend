// check-routes.ts
// Place this file in: src/scripts/check-routes.ts
// Run with: npx ts-node -r tsconfig-paths/register src/scripts/check-routes.ts

import { buildApp } from "../core/http/app";

const app = buildApp();

console.log("\n=== DIAGNOSTIC: Checking Routes ===\n");

// @ts-ignore
const stack = app._router?.stack || [];

console.log(`Total middleware/routers in stack: ${stack.length}\n`);

let routeCount = 0;
let routerCount = 0;

stack.forEach((layer: any, index: number) => {
  if (layer.route) {
    routeCount++;
    const methods = Object.keys(layer.route.methods || {}).map(m => m.toUpperCase()).join(",");
    console.log(`[${index}] ROUTE: ${methods.padEnd(6)} ${layer.route.path}`);
  } else if (layer.name === "router") {
    routerCount++;
    const regexp = layer.regexp?.toString() || "no-regexp";
    console.log(`[${index}] ROUTER: ${layer.name} - regexp: ${regexp.substring(0, 80)}...`);
    
    // Try to look inside the router
    if (layer.handle?.stack) {
      console.log(`     -> Has ${layer.handle.stack.length} sub-routes/middleware`);
      layer.handle.stack.forEach((subLayer: any, subIndex: number) => {
        if (subLayer.route) {
          const methods = Object.keys(subLayer.route.methods || {}).map(m => m.toUpperCase()).join(",");
          console.log(`        [${subIndex}] ${methods.padEnd(6)} ${subLayer.route.path}`);
        } else {
          console.log(`        [${subIndex}] ${subLayer.name || 'anonymous'}`);
        }
      });
    }
  } else {
    console.log(`[${index}] MIDDLEWARE: ${layer.name || 'anonymous'}`);
  }
});

console.log(`\n=== SUMMARY ===`);
console.log(`Direct routes: ${routeCount}`);
console.log(`Routers: ${routerCount}`);
console.log(`\n=== CHECKING IMPORTS ===`);

// Check if routers are properly imported
import usageRoutes from "../modules/usage/routes";
import router from "../core/http/router";

console.log("\nusageRoutes type:", typeof usageRoutes);
console.log("usageRoutes constructor:", usageRoutes?.constructor?.name);
console.log("usageRoutes.stack length:", (usageRoutes as any)?.stack?.length);

console.log("\nMain router type:", typeof router);
console.log("Main router constructor:", router?.constructor?.name);
console.log("Main router.stack length:", (router as any)?.stack?.length);

// List all routes in the usage router
console.log("\n=== USAGE ROUTER ROUTES ===");
if ((usageRoutes as any)?.stack) {
  (usageRoutes as any).stack.forEach((layer: any, index: number) => {
    if (layer.route) {
      const methods = Object.keys(layer.route.methods || {}).map(m => m.toUpperCase()).join(",");
      console.log(`[${index}] ${methods.padEnd(6)} ${layer.route.path}`);
    } else {
      console.log(`[${index}] ${layer.name || 'middleware'}`);
    }
  });
} else {
  console.log("ERROR: usageRoutes has no stack!");
}

console.log("\n=== END DIAGNOSTIC ===\n");