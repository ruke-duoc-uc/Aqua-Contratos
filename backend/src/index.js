/**
 * Punto de entrada del servidor Backend (Node.js + Express + MongoDB/Mongoose)
 * Carga variables de entorno antes de importar módulos que las leen.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const [{ default: app }, { db }] = await Promise.all([
    import("./app.js"),
    import("./data/db.js"),
]);

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
    console.log(`=========================================`);
    console.log(`Aqua-Contratos API REST en ejecución`);
    console.log(`Servidor escuchando en: http://localhost:${PORT}`);
    console.log(`Documentación Swagger: http://localhost:${PORT}/api/docs`);
    console.log(
        `Base de datos: ${
            db.isUsingMongo()
                ? "MongoDB Conectado (" + db.getMongoUri() + ")"
                : "Respaldo JSON Local (" + db.getDbFilePath() + ")"
        }`
    );
    console.log(`=========================================`);
});
