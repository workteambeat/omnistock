import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/require-user";

export const dynamic = "force-dynamic";

export default async function SwaggerPage() {
  const session = await requireUser();
  if (!session) redirect("/login");

  const specUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/api/openapi`;

  return (
    <html>
      <head>
        <title>OmniStock API - Swagger UI</title>
        <link rel="stylesheet" type="text/css" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
        <style>{`
          body {
            margin: 0;
            padding: 0;
            font-family: var(--font-sans, system-ui, sans-serif);
          }
          #swagger-ui {
            max-width: 1200px;
            margin: 0 auto;
            padding: 2rem;
          }
        `}</style>
      </head>
      <body>
        <div id="swagger-ui"></div>
        <script
          async
          src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"
          crossOrigin="anonymous"
        />
        <script
          async
          src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-standalone-preset.js"
          crossOrigin="anonymous"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.onload = function() {
                SwaggerUIBundle({
                  url: "${specUrl}",
                  dom_id: '#swagger-ui',
                  presets: [
                    SwaggerUIBundle.presets.apis,
                    SwaggerUIStandalonePreset
                  ],
                  layout: "StandaloneLayout",
                  deepLinking: true,
                  showExtensions: true,
                  showCommonExtensions: true,
                  tryItOutEnabled: true,
                  persistAuthorization: true,
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}