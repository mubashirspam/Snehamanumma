/** Apply the SQL migrations in ./drizzle to DATABASE_URL. */
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db } from "../src/db";

migrate(db, { migrationsFolder: "drizzle" })
  .then(async () => {
    console.log("Database is up to date.");
    await db.$client.end();
  })
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
