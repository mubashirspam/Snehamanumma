/**
 * Create a login from the command line (use it for the first admin):
 *   npm run user:create -- --username admin --name "Your Name" --role admin --password 'secret' [--person c01-biyyathu]
 */
import { db } from "../src/db";
import { asRole } from "../src/lib/roles";
import { createLogin } from "../src/lib/server/users";

function arg(name: string) {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
}

async function main() {
  const username = arg("username");
  const password = arg("password");
  if (!username || !password) {
    console.log('Usage: npm run user:create -- --username admin --name "Name" --role admin --password secret [--person <personId>]');
    process.exit(1);
  }
  await createLogin({ username, password, name: arg("name") ?? username, role: asRole(arg("role") ?? "member"), personId: arg("person") ?? null });
  console.log(`Created login “${username.toLowerCase()}” (${asRole(arg("role") ?? "member")}).`);
  await db.$client.end();
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
