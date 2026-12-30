import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
test("Postgres isolates each user's events across sign-ins", async () => {
  const pg = new PGlite();
  try {
    const [alice, bob] = [crypto.randomUUID(), crypto.randomUUID()];
    await pg.exec(`create role authenticated; create role anon; create schema auth;
 create table auth.users(id uuid primary key);
 insert into auth.users values ('${alice}'),('${bob}');
 create function auth.uid() returns uuid language sql stable as $$select current_setting('test.uid')::uuid$$;
 grant usage on schema auth to authenticated;`);
    await pg.exec(
      await readFile(new URL("./schema.sql", import.meta.url), "utf8"),
    );
    const login = async (id) =>
      pg.exec(`set role authenticated; set test.uid='${id}';`);
    const list = async () =>
      (await pg.query("select kind from coach_events order by kind")).rows.map(
        (r) => r.kind,
      );
    const add = async (kind) =>
      pg.query(
        "insert into coach_events(kind,body) values ($1,'{}') returning id,created_at",
        [kind],
      );
    await login(alice);
    for (const kind of ["chat", "profile", "practice"]) await add(kind);
    await login(bob);
    assert.deepEqual(await list(), []);
    await assert.rejects(
      pg.query(
        "insert into coach_events(owner_id,kind,body) values ($1,'chat','{}')",
        [alice],
      ),
    );
    await add("practice");
    await pg.exec("delete from coach_events");
    assert.deepEqual(await list(), []);
    await pg.exec("set role anon");
    await assert.rejects(list());
    await assert.rejects(add("chat"));
    await login(alice);
    assert.deepEqual(await list(), ["chat", "practice", "profile"]);
  } finally {
    await pg.close();
  }
});
