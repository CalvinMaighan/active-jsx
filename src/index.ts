/**
 * Client entry point.
 *
 * The server renderer lives behind `@calvinjs/active-jsx/server` and is never
 * re-exported here: importing this module must not pull DOM code into a build
 * that only serializes HTML, and vice versa.
 */
export * from "./client/index.ts";
