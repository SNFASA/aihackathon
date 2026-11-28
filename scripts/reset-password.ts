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
        if (char === "\u0003") return finish(new Error("Cancelled."));
        if (char === "\r" || char === "\n") return finish();
        if (char === "\u007f" || char === "\b") { answer = answer.slice(0, -1); continue; }
        if (char >= " ") answer += char;
      }
    };
    input.on("data", onData);
  });
}

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === "--") args.shift();
  const username = args[0]?.trim().toLowerCase();
  if (!username || args.length !== 1) throw new Error("Usage: pnpm auth:reset-password -- <username>");
  const user = await prisma.user.findUnique({ where: { username }, select: { id: true } });
  if (!user) throw new Error("Account not found.");
  const password = await askHidden("New password (12+ characters): ");
  if (password.length < 12 || password.length > 256) throw new Error("Password must be between 12 and 256 characters.");
  const confirmation = await askHidden("Confirm password: ");
  if (password !== confirmation) throw new Error("Passwords do not match.");
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(password) } });
  await prisma.session.deleteMany({ where: { userId: user.id } });
  process.stdout.write("Password updated for " + username + ".\n");
}

main().catch((error) => {
  process.stderr.write((error instanceof Error ? error.message : "Could not update password") + "\n");
  process.exitCode = 1;
}).finally(async () => {
  await prisma.$disconnect();
});
