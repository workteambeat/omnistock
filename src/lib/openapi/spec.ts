export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "OmniStock API",
    description: "API REST para gestión de inventario multi-empresa",
    version: "1.0.0",
    contact: {
      name: "OmniStock Support",
      email: "support@omnistock.local",
    },
  },
  servers: [
    {
      url: "http://localhost:3000/api",
      description: "Servidor de desarrollo",
    },
    {
      url: "https://api.omnistock.local/api",
      description: "Servidor de producción",
    },
  ],
  tags: [
    { name: "auth", description: "Autenticación y sesiones" },
    { name: "products", description: "Gestión de productos" },
    { name: "movements", description: "Movimientos de stock" },
    { name: "purchases", description: "Órdenes de compra" },
    { name: "sales", description: "Órdenes de venta" },
    { name: "transfers", description: "Transferencias entre almacenes" },
    { name: "alerts", description: "Alertas de inventario" },
    { name: "reports", description: "Reportes y exportaciones" },
    { name: "webhooks", description: "Webhooks para integraciones" },
  ],
  paths: {
    "/auth/register": {
      post: {
        tags: ["auth"],
        summary: "Registrar nueva organización",
        description: "Crea una nueva organización y su usuario propietario",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["orgName", "name", "email", "password"],
                properties: {
                  orgName: { type: "string", description: "Nombre de la organización" },
                  name: { type: "string", description: "Nombre del usuario" },
                  email: { type: "string", format: "email" },
                  password: { type: "string", format: "password", minLength: 8 },
                },
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Organización creada exitosamente",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    user: { $ref: "#/components/schemas/User" },
                    organization: { $ref: "#/components/schemas/Organization" },
                  },
                },
              },
            },
          },
          "400": { description: "Datos inválidos" },
          "409": { description: "Email ya registrado" },
        },
      },
    },
    "/auth/login": {
      post: {
        tags: ["auth"],
        summary: "Iniciar sesión",
        description: "Autentica un usuario y crea una sesión",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "password"],
                properties: {
                  email: { type: "string", format: "email" },
                  password: { type: "string", format: "password" },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Login exitoso",
            headers: {
              "Set-Cookie": {
                description: "Cookie de sesión",
                schema: { type: "string" },
              },
            },
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    user: { $ref: "#/components/schemas/User" },
                  },
                },
              },
            },
          },
          "401": { description: "Credenciales inválidas" },
          "429": { description: "Demasiados intentos" },
        },
      },
    },
    "/auth/logout": {
      post: {
        tags: ["auth"],
        summary: "Cerrar sesión",
        description: "Invalida la sesión actual",
        responses: {
          "200": { description: "Sesión cerrada" },
          "401": { description: "No autorizado" },
        },
      },
    },
    "/products": {
      get: {
        tags: ["products"],
        summary: "Listar productos",
        description: "Obtiene una lista paginada de productos",
        parameters: [
          { name: "page", in: "query", schema: { type: "integer", default: 1 } },
          { name: "pageSize", in: "query", schema: { type: "integer", default: 20 } },
          { name: "search", in: "query", schema: { type: "string" } },
          { name: "categoryId", in: "query", schema: { type: "string", format: "uuid" } },
          { name: "barcode", in: "query", schema: { type: "string" }, description: "Buscar por código de barras o SKU" },
        ],
        responses: {
          "200": {
            description: "Lista de productos",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    rows: { type: "array", items: { $ref: "#/components/schemas/Product" } },
                    total: { type: "integer" },
                    page: { type: "integer" },
                    pageSize: { type: "integer" },
                  },
                },
              },
            },
          },
          "401": { description: "No autorizado" },
        },
      },
      post: {
        tags: ["products"],
        summary: "Crear producto",
        description: "Crea un nuevo producto en el catálogo",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ProductInput" },
            },
          },
        },
        responses: {
          "201": {
            description: "Producto creado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Product" },
              },
            },
          },
          "400": { description: "Datos inválidos" },
          "409": { description: "SKU duplicado" },
        },
      },
    },
    "/products/{id}": {
      get: {
        tags: ["products"],
        summary: "Obtener producto",
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
        ],
        responses: {
          "200": {
            description: "Producto encontrado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Product" },
              },
            },
          },
          "404": { description: "Producto no encontrado" },
        },
      },
      patch: {
        tags: ["products"],
        summary: "Actualizar producto",
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ProductInput" },
            },
          },
        },
        responses: {
          "200": {
            description: "Producto actualizado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Product" },
              },
            },
          },
          "404": { description: "Producto no encontrado" },
        },
      },
      delete: {
        tags: ["products"],
        summary: "Eliminar producto",
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
        ],
        responses: {
          "200": { description: "Producto eliminado o archivado" },
          "404": { description: "Producto no encontrado" },
        },
      },
    },
    "/movements": {
      get: {
        tags: ["movements"],
        summary: "Listar movimientos",
        parameters: [
          { name: "page", in: "query", schema: { type: "integer", default: 1 } },
          { name: "pageSize", in: "query", schema: { type: "integer", default: 20 } },
          { name: "productId", in: "query", schema: { type: "string", format: "uuid" } },
          { name: "warehouseId", in: "query", schema: { type: "string", format: "uuid" } },
          { name: "from", in: "query", schema: { type: "string", format: "date" } },
          { name: "to", in: "query", schema: { type: "string", format: "date" } },
        ],
        responses: {
          "200": {
            description: "Lista de movimientos",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    rows: { type: "array", items: { $ref: "#/components/schemas/Movement" } },
                    total: { type: "integer" },
                  },
                },
              },
            },
          },
        },
      },
      post: {
        tags: ["movements"],
        summary: "Registrar movimiento",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/MovementInput" },
            },
          },
        },
        responses: {
          "201": {
            description: "Movimiento registrado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Movement" },
              },
            },
          },
          "400": { description: "Datos inválidos o stock insuficiente" },
        },
      },
    },
    "/alerts": {
      get: {
        tags: ["alerts"],
        summary: "Listar alertas",
        parameters: [
          { name: "type", in: "query", schema: { type: "string", enum: ["out_of_stock", "low_stock", "replenishment", "expiring", "expired"] } },
          { name: "acknowledged", in: "query", schema: { type: "boolean" } },
        ],
        responses: {
          "200": {
            description: "Lista de alertas",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/Alert" },
                },
              },
            },
          },
        },
      },
    },
    "/alerts/{id}/acknowledge": {
      patch: {
        tags: ["alerts"],
        summary: "Reconocer alerta",
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
        ],
        responses: {
          "200": { description: "Alerta reconocida" },
          "404": { description: "Alerta no encontrada" },
        },
      },
    },
    "/webhooks": {
      get: {
        tags: ["webhooks"],
        summary: "Listar webhooks",
        responses: {
          "200": {
            description: "Lista de webhooks",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/Webhook" },
                },
              },
            },
          },
        },
      },
      post: {
        tags: ["webhooks"],
        summary: "Crear webhook",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["url", "events"],
                properties: {
                  url: { type: "string", format: "uri" },
                  events: { type: "array", items: { type: "string" } },
                  secret: { type: "string" },
                },
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Webhook creado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Webhook" },
              },
            },
          },
        },
      },
    },
    "/webhooks/{id}": {
      get: {
        tags: ["webhooks"],
        summary: "Obtener webhook con historial de entregas",
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
          { name: "deliveries", in: "query", schema: { type: "boolean" }, description: "Incluir historial de entregas" },
        ],
        responses: {
          "200": {
            description: "Webhook encontrado",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    webhook: { $ref: "#/components/schemas/Webhook" },
                    deliveries: { type: "array", items: { $ref: "#/components/schemas/WebhookDelivery" } },
                  },
                },
              },
            },
          },
          "404": { description: "Webhook no encontrado" },
        },
      },
      patch: {
        tags: ["webhooks"],
        summary: "Actualizar webhook",
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  url: { type: "string", format: "uri" },
                  events: { type: "array", items: { type: "string" } },
                  secret: { type: "string" },
                  active: { type: "boolean" },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Webhook actualizado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Webhook" },
              },
            },
          },
          "404": { description: "Webhook no encontrado" },
        },
      },
      delete: {
        tags: ["webhooks"],
        summary: "Eliminar webhook",
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
        ],
        responses: {
          "200": { description: "Webhook eliminado" },
          "404": { description: "Webhook no encontrado" },
        },
      },
    },
    "/api-keys": {
      get: {
        tags: ["api-keys"],
        summary: "Listar API keys",
        responses: {
          "200": {
            description: "Lista de API keys",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    apiKeys: { type: "array", items: { $ref: "#/components/schemas/ApiKey" } },
                  },
                },
              },
            },
          },
        },
        security: [{ apiKeyAuth: [] }, { cookieAuth: [] }],
      },
      post: {
        tags: ["api-keys"],
        summary: "Crear API key",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ApiKeyInput" },
            },
          },
        },
        responses: {
          "201": {
            description: "API key creada (incluye secret solo en creación)",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ApiKeyWithSecret" },
              },
            },
          },
          "400": { description: "Datos inválidos" },
        },
        security: [{ apiKeyAuth: [] }, { cookieAuth: [] }],
      },
    },
    "/api-keys/{id}": {
      delete: {
        tags: ["api-keys"],
        summary: "Revocar API key",
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
        ],
        responses: {
          "200": { description: "API key revocada" },
          "404": { description: "API key no encontrada" },
        },
        security: [{ apiKeyAuth: [] }, { cookieAuth: [] }],
      },
    },
  },
  components: {
    schemas: {
      User: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          email: { type: "string", format: "email" },
          name: { type: "string" },
          role: { type: "string", enum: ["owner", "admin", "operator"] },
          orgId: { type: "string", format: "uuid" },
        },
      },
      Organization: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          name: { type: "string" },
          currency: { type: "string", default: "EUR" },
          timezone: { type: "string", default: "UTC" },
          locale: { type: "string", default: "es" },
        },
      },
      Product: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          sku: { type: "string" },
          name: { type: "string" },
          description: { type: "string" },
          barcode: { type: "string" },
          cost: { type: "string" },
          price: { type: "string" },
          status: { type: "string", enum: ["active", "discontinued"] },
          minStock: { type: "string" },
          reorderPoint: { type: "string" },
          trackLot: { type: "boolean" },
          trackSerial: { type: "boolean" },
          trackExpiry: { type: "boolean" },
          createdAt: { type: "string", format: "date-time" },
        },
      },
      ProductInput: {
        type: "object",
        required: ["sku", "name"],
        properties: {
          sku: { type: "string" },
          name: { type: "string" },
          description: { type: "string" },
          barcode: { type: "string" },
          cost: { type: "number" },
          price: { type: "number" },
          minStock: { type: "number" },
          reorderPoint: { type: "number" },
          trackLot: { type: "boolean" },
          trackSerial: { type: "boolean" },
          trackExpiry: { type: "boolean" },
        },
      },
      Movement: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          type: { type: "string" },
          productId: { type: "string", format: "uuid" },
          warehouseId: { type: "string", format: "uuid" },
          quantity: { type: "string" },
          unitCost: { type: "string" },
          lot: { type: "string" },
          serialNumber: { type: "string" },
          expiryDate: { type: "string", format: "date" },
          createdAt: { type: "string", format: "date-time" },
        },
      },
      MovementInput: {
        type: "object",
        required: ["type", "productId", "warehouseId", "quantity"],
        properties: {
          type: { type: "string", enum: ["purchase", "sale", "adjustment_in", "adjustment_out", "customer_return", "supplier_return", "production", "consumption", "shrinkage"] },
          productId: { type: "string", format: "uuid" },
          warehouseId: { type: "string", format: "uuid" },
          quantity: { type: "number" },
          unitCost: { type: "number" },
          lot: { type: "string" },
          serialNumber: { type: "string" },
          expiryDate: { type: "string", format: "date" },
        },
      },
      Alert: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          type: { type: "string", enum: ["out_of_stock", "low_stock", "replenishment", "expiring", "expired"] },
          productId: { type: "string", format: "uuid" },
          warehouseId: { type: "string", format: "uuid" },
          message: { type: "string" },
          acknowledged: { type: "boolean" },
          createdAt: { type: "string", format: "date-time" },
        },
      },
      Webhook: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          url: { type: "string", format: "uri" },
          events: { type: "array", items: { type: "string" } },
          active: { type: "boolean" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      WebhookDelivery: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          webhookId: { type: "string", format: "uuid" },
          event: { type: "string" },
          payload: { type: "object" },
          status: { type: "string", enum: ["pending", "success", "failed"] },
          attempt: { type: "integer" },
          maxAttempts: { type: "integer" },
          nextRetryAt: { type: "string", format: "date-time", nullable: true },
          responseStatus: { type: "integer", nullable: true },
          responseBody: { type: "string", nullable: true },
          error: { type: "string", nullable: true },
          createdAt: { type: "string", format: "date-time" },
          completedAt: { type: "string", format: "date-time", nullable: true },
        },
      },
      ApiKey: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          name: { type: "string" },
          prefix: { type: "string" },
          permissions: { type: "array", items: { type: "string" } },
          expiresAt: { type: "string", format: "date-time", nullable: true },
          lastUsedAt: { type: "string", format: "date-time", nullable: true },
          createdAt: { type: "string", format: "date-time" },
        },
      },
      ApiKeyWithSecret: {
        allOf: [
          { $ref: "#/components/schemas/ApiKey" },
          {
            type: "object",
            properties: {
              secret: { type: "string", description: "Only returned on creation" },
            },
          },
        ],
      },
      ApiKeyInput: {
        type: "object",
        required: ["name"],
        properties: {
          name: { type: "string", minLength: 1, maxLength: 100 },
          permissions: { type: "array", items: { type: "string" } },
          expiresAt: { type: "string", format: "date-time" },
        },
      },
    },
    securitySchemes: {
      cookieAuth: {
        type: "apiKey",
        in: "cookie",
        name: "omnistock_session",
      },
      apiKeyAuth: {
        type: "apiKey",
        in: "header",
        name: "X-API-Key",
        description: "API Key authentication (format: osigk_xxxx_yyyy or Bearer osigk_xxxx_yyyy)",
      },
    },
  },
  security: [
    { cookieAuth: [] },
    { apiKeyAuth: [] },
  ],
} as const;

export type OpenApiSpec = typeof openApiSpec;