const { PGlite } = require("@electric-sql/pglite");
const fs = require("node:fs");
const assert = require("node:assert/strict");
(async () => {
  const db = new PGlite();
  const a = "00000000-0000-4000-8000-000000000001",
    b = "00000000-0000-4000-8000-000000000002";
  await db.exec(`create role anon;create role authenticated;create schema auth;create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;
create table candidate_profiles(user_id uuid primary key);insert into candidate_profiles values('${a}'),('${b}');create table career_fields(slug text primary key);insert into career_fields values('business');create table professional_entries(id uuid primary key default gen_random_uuid(),user_id uuid references candidate_profiles(user_id),field_slug text references career_fields(slug),kind text,title text check(length(title)<=160),organization text,description text);alter table professional_entries enable row level security;create policy own on professional_entries for select to authenticated using(user_id=auth.uid());grant select on professional_entries to authenticated;`);
  await db.exec(
    fs.readFileSync(
      "supabase/migrations/202609260001_preparation_studio.sql",
      "utf8",
    ),
  );
  async function as(id, fn) {
    await db.exec(`set role authenticated;set request.jwt.claim.sub='${id}';`);
    try {
      return await fn();
    } finally {
      await db.exec("reset role;reset request.jwt.claim.sub;");
    }
  }
  const document = {
    mission: "brief",
    solution: "Public practice solution. ".repeat(5),
    answers: { intro: "PRIVATE INTERVIEW" },
    reflection: "PRIVATE NOTES",
  };
  let w = await as(
    a,
    async () =>
      (
        await db.query("select * from save_preparation($1,$2,$3)", [
          "general",
          document,
          0,
        ])
      ).rows[0],
  );
  assert.equal(w.version, 1);
  await as(b, async () => {
    assert.equal(
      (await db.query("select * from preparation_workspaces")).rows.length,
      0,
    );
    await assert.rejects(
      db.query("select share_preparation_practice($1,$2,$3,$4)", [
        w.id,
        "business",
        "Other persons work",
        w.version,
      ]),
    );
    assert.equal(
      (
        await db.query(
          "delete from preparation_workspaces where id=$1 returning id",
          [w.id],
        )
      ).rows.length,
      0,
    );
  });
  await as(a, async () => {
    await assert.rejects(
      db.query(
        "insert into preparation_workspaces(user_id,scope) values($1,$2)",
        [a, "general"],
      ),
    );
    await assert.rejects(
      db.query("select * from save_preparation($1,$2,$3)", [
        "general",
        document,
        0,
      ]),
    );
    w = (
      await db.query("select * from save_preparation($1,$2,$3)", [
        "general",
        document,
        1,
      ])
    ).rows[0];
    assert.equal(w.version, 2);
    await assert.rejects(
      db.query("select * from save_preparation($1,$2,$3)", [
        "general",
        document,
        1,
      ]),
    );
    await assert.rejects(
      db.query("select * from save_preparation($1,$2,$3)", ["general", [], 2]),
    );
    await assert.rejects(
      db.query("select share_preparation_practice($1,$2,$3,$4)", [
        w.id,
        "business",
        "Stale preview",
        1,
      ]),
    );
    await assert.rejects(
      db.query("select * from save_preparation($1,$2,$3)", [
        "not-a-scope",
        document,
        0,
      ]),
    );
    await assert.rejects(
      db.query("select * from save_preparation($1,$2,$3)", [
        "general",
        { solution: "x".repeat(400001) },
        2,
      ]),
    );
    const x = (
      await db.query("select share_preparation_practice($1,$2,$3,$4) id", [
        w.id,
        "business",
        "Practice",
        w.version,
      ])
    ).rows[0].id;
    const y = (
      await db.query("select share_preparation_practice($1,$2,$3,$4) id", [
        w.id,
        "business",
        "Practice",
        w.version,
      ])
    ).rows[0].id;
    assert.equal(x, y);
    const shared = (
      await db.query(
        "select description from professional_entries where id=$1",
        [x],
      )
    ).rows[0].description;
    assert.equal(shared, document.solution);
    assert.ok(!shared.includes("PRIVATE"));
    await db.query("delete from preparation_workspaces where id=$1", [w.id]);
    assert.equal(
      (await db.query("select * from preparation_workspaces")).rows.length,
      0,
    );
  });
  await as("00000000-0000-4000-8000-000000000099", async () => {
    await assert.rejects(
      db.query("select * from save_preparation($1,$2,$3)", [
        "general",
        document,
        0,
      ]),
    );
  });
  await db.exec("set role anon;");
  await assert.rejects(db.query("select * from preparation_workspaces"));
  await db.exec("reset role;");
  await db.close();
  console.log(
    "PASS studio database: exact migration, owner isolation, write restrictions, optimistic conflicts, idempotent explicit sharing, exclusion of interview answers and owner deletion.",
  );
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
