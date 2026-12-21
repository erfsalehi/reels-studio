import { Queue, Problem } from "./queue.mjs";
import { account } from "./catalog.mjs";
import { server } from "./server.mjs";

const [command = "serve", id, arg, extra] = process.argv.slice(2);
const q = new Queue();
const output = (data) => console.log(JSON.stringify(data, null, 2));
process.env.REEL_LOW_LOAD ??= "1";
const { commands, tool } = ["serve", "status", "due", "claim", "issue", "posted", "verify", "audit", "brief"].includes(command)
  ? { commands: new Set() }
  : await import("./tools.mjs");
try {
  if (commands.has(command)) {
    const result = await tool(q, command, process.argv.slice(3));
    output(result);
    if (result?.ok === false) process.exitCode = 1;
  } else
    switch (command) {
      case "serve": {
        const port = Number(process.env.HALACHI_PORT || 4337);
        const srv = await server(q);
        srv.on("error", (e) => {
          console.error(e.message);
          process.exitCode = 1;
        });
        srv.listen(port, "127.0.0.1", () => console.log("حالا چی؟  http://127.0.0.1:" + srv.address().port));
        break;
      }
      case "audit": {
        const selected = [...q.items.values()].filter((i) => i.ready && !i.historical && (!id || i.id === id));
        if (!selected.length) throw new Problem("ویدیوی قابل بررسی پیدا نشد.");
        for (const item of selected) {
          const a = await q.audit(item, true);
          console.log(item.id, item.title, a.ok ? "PASS" : a.errors.join(" / "));
          if (!a.ok) process.exitCode = 1;
        }
        break;
      }
      case "due":
        output({ account, due: q.due() });
        break;
      case "claim":
        output(await q.take(id));
        break;
      case "verify":
        output(await q.verify(id, arg));
        break;
      case "posted":
        q.posted(id, arg, extra);
        output({ published: q.row(id).published });
        break;
      case "issue":
        q.issue(id, arg, extra);
        output({ state: q.row(id).state });
        break;
      case "brief":
        output(
          q
            .list()
            .filter((p) => p.group === "scripts" && (id ? p.id === id : p.chosen))
            .map(({ id, title, script, logline }) => ({ id, title, script, logline })),
        );
        break;
      case "status":
        output(
          q
            .list()
            .filter((i) => i.group !== "scripts")
            .map(({ id, title, qa, state, link, due, stale }) => ({ id, title, state, due, stale, checks: qa?.ok, link })),
        );
        break;
      default:
        throw new Problem(
          "tools | serve | audit [id] | prepare id [--through STAGE] [--voice] [--lyria] | brief [id] | status | due | claim | verify id lease | posted id lease link | issue id lease reason",
        );
    }
} catch (e) {
  if (commands.has(command)) output({ ok: false, command, error: e.message });
  else console.error(e.message);
  process.exitCode = 1;
} finally {
  if (command !== "serve") q.close();
}
