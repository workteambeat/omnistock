"use client";

export function ApiDocsClient() {
  return (
    <section className="card">
      <div className="card-header">
        <h2>Swagger UI</h2>
        <a href="/api/openapi" target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
          Ver JSON OpenAPI
        </a>
      </div>
      <div className="api-docs-container">
        <iframe
          src="/api-docs/swagger"
          title="Swagger UI"
          className="swagger-iframe"
          sandbox="allow-same-origin allow-scripts"
        />
      </div>
      <style jsx>{`
        .api-docs-container {
          width: 100%;
          height: 70vh;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-md);
          overflow: hidden;
        }
        .swagger-iframe {
          width: 100%;
          height: 100%;
          border: none;
        }
      `}</style>
    </section>
  );
}