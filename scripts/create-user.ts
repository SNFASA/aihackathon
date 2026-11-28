import { prisma } from "../lib/prisma";
import { hashPassword } from "../lib/password";

function askHidden(prompt: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const input = process.stdin;
    if (!input.isTTY || typeof input.setRawMode !== "function") {
      reject(new Error("Run this command in an interactive terminal so the password can be hidden."));
      return;
    }

    process.stdout.write(prompt);
    input.setEncoding("utf8");
    input.setRawMode(true);
    input.resume();
    let answer = "";

    const finish = (error?: Error) => {
      input.setRawMode(false);
      input.pause();
      input.removeListener("data", onData);
      process.stdout.write("\n");
      if (error) reject(error);
      else resolve(answer);
    };

    const onData = (chunk: string) => {
      for (const char of chunk) {
        if (char === "\u0003") {
          finish(new Error("Cancelled."));
          return;
        }
        if (char === "\r" || char === "\n") {
          finish();
          return;
        }
        if (char === "\u007f" || char === "\b") {
          answer = answer.slice(0, -1);
          continue;
        }
        if (char >= " ") answer += char;
      }
    };

    input.on("data", onData);
  });
}

async function main() {

  const args = process.argv.slice(2);
  if (args[0] === "--") args.shift();
  const [rawUsername, displayName, ...flags] = args;
  if (!rawUsername || !displayName) {
    throw new Error("Usage: pnpm auth:create-user -- <username> <display-name> [--admin]");
  }

  const username = rawUsername.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9._@-]{2,63}$/.test(username)) {
    throw new Error("Username must be 3-64 characters using letters, numbers, dot, underscore, @, or hyphen.");
  }
  if (displayName.trim().length < 2 || displayName.trim().length > 100) {
    throw new Error("Display name must be between 2 and 100 characters.");
  }

  const password = await askHidden("New password (12+ characters): ");
  if (password.length < 12 || password.length > 256) {
    throw new Error("Password must be between 12 and 256 characters.");
  }
  const confirmation = await askHidden("Confirm password: ");
  if (password !== confirmation) throw new Error("Passwords do not match.");

  const user = await prisma.user.create({
    data: {
      username,
      displayName: displayName.trim(),
      passwordHash: await hashPassword(password),
      role: flags.includes("--admin") ? "ADMIN" : "OFFICER",
    },
    select: { username: true, displayName: true, role: true },
  });
  process.stdout.write("Created " + user.role.toLowerCase() + " account: " + user.username + "\n");
}

main().catch((error) => {
  process.stderr.write((error instanceof Error ? error.message : "Could not create account") + "\n");
  process.exitCode = 1;
}).finally(async () => {
  await prisma.$disconnect();
});
