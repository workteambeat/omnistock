import pino from "pino";

const isProduction = process.env.NODE_ENV === "production";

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

export const logger = pino(
  {
    level: process.env.LOG_LEVEL || "info",
    formatters: {
      level: (label) => ({ level: label }),
    },
    base: {
      service: "omnistock",
      env: process.env.NODE_ENV,
    },
  },
  pino.multistream(transports.map((t) => ({ stream: t })))
);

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

function generateId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID().slice(0, 8);
  }
  return Math.random().toString(36).slice(2, 10);
}

export function generateRequestId(): string {
  return generateId();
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