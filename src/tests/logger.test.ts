import { describe, it, expect } from "vitest";
import { generateRequestId } from "@/lib/observability/request-id";
import {
  logger,
  createChildLogger,
  createRequestLogger,
  logWithContext,
  requestLogger,
} from "@/lib/observability/logger";

describe("observability/request-id", () => {
  it("genera ids no vacíos y únicos", () => {
    const a = generateRequestId();
    const b = generateRequestId();
    expect(typeof a).toBe("string");
    expect(a.length).toBeGreaterThan(0);
    expect(a).not.toBe(b);
  });
});

describe("observability/logger", () => {
  it("expone un logger pino funcional", () => {
    expect(typeof logger.info).toBe("function");
    expect(typeof logger.error).toBe("function");
    expect(() => logger.info({ test: true }, "logger test")).not.toThrow();
  });

  it("createChildLogger y createRequestLogger crean hijos con bindings", () => {
    const child = createChildLogger({ module: "test" });
    const reqChild = createRequestLogger("req-1", "org-1", "user-1");
    expect(typeof child.info).toBe("function");
    expect(typeof reqChild.info).toBe("function");
    expect(() => reqChild.info("request logger test")).not.toThrow();
  });

  it("logWithContext y requestLogger no lanzan errores", () => {
    expect(() => logWithContext("info", "ctx test", { foo: "bar" })).not.toThrow();
    expect(() => requestLogger.info("req logger test", { foo: "bar" })).not.toThrow();
    expect(() => requestLogger.warn("warn test")).not.toThrow();
    expect(() => requestLogger.error("error test")).not.toThrow();
    expect(() => requestLogger.debug("debug test")).not.toThrow();
  });
});
