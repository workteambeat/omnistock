import pino from "pino";
import { generateRequestId } from "./request-id";

export { generateRequestId };

const isProduction = process.env.NODE_ENV === "production";

function buildLogger(): pino.Logger {
  const options: pino.LoggerOptions = {
    level: process.env.LOG_LEVEL || "info",
    formatters: {
      level: (label) => ({ level: label }),
    },
    base: {
      service: "omnistock",
      env: process.env.NODE_ENV,
    },
  };

  // pino.transport utiliza worker threads y solo existe en Node.js.
  // Si el módulo fue empaquetado por un bundler que no lo soporta
  // (p. ej. edge/browser), degradamos a un destino simple.
  if (typeof pino.transport !== "function") {
    return pino(options);
  }

  try {
    const prettyTransport = pino.transport({
      target: "pino-pretty",
      options: {
        colorize: true,
        translateTime: "SYS:standard",
        ignore: "pid,hostname",
        messageFormat: "{msg} {reqId} {orgId} {userId}",
      },
    });

    const fileTransport = pino.transport({
      target: "pino/file",
      options: { destination: "./logs/app.log", mkdir: true },
    });

    const transports = isProduction
      ? [fileTransport]
      : [prettyTransport, fileTransport];

    return pino(
      options,
      pino.multistream(transports.map((t) => ({ stream: t })))
    );
  } catch {
    // Fallback: nunca romper el arranque por el logging.
    return pino(options);
  }
}

export const logger = buildLogger();

export function createChildLogger(bindings: Record<string, unknown>) {
  return logger.child(bindings);
}

export function createRequestLogger(reqId: string, orgId?: string, userId?: string) {
  return logger.child({
    reqId,
    orgId,
    userId,
  });
}

export type LogLevel = "trace" | "debug" | "info" | "warn" | "error" | "fatal";

export function logWithContext(
  level: LogLevel,
  message: string,
  context: Record<string, unknown> = {}
) {
  logger[level](context, message);
}

export const requestLogger = {
  info: (msg: string, ctx?: Record<string, unknown>) => logger.info(ctx, msg),
  warn: (msg: string, ctx?: Record<string, unknown>) => logger.warn(ctx, msg),
  error: (msg: string, ctx?: Record<string, unknown>) => logger.error(ctx, msg),
  debug: (msg: string, ctx?: Record<string, unknown>) => logger.debug(ctx, msg),
};
