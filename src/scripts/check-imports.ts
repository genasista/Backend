import "dotenv/config";
console.log("1. Loaded dotenv");

import router from "../core/http/router";
console.log("2. Loaded main router");

import usageRoutes from "../modules/usage/routes";
console.log("3. Loaded usage routes");

import { buildApp } from "../core/http/app";
console.log("4. Loaded buildApp");

const app = buildApp();
console.log("5. Built app");

console.log("\nRouter stack length:", (router as any)?.stack?.length);
console.log("UsageRoutes stack length:", (usageRoutes as any)?.stack?.length);

// @ts-ignore
console.log("App router stack length:", app._router?.stack?.length);