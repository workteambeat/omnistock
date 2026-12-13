import { migrate } from "./client";

migrate()
  .then(() => {
    console.log("Migraciones aplicadas");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Error al migrar:", error);
    process.exit(1);
  });
