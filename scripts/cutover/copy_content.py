#!/usr/bin/env python3
"""Copy the product's own content to the new production database (docs/56, stage B; C723). No school, no person.

    python3 scripts/cutover/copy_content.py --from SOURCE --to TARGET                 copy, then compare
    python3 scripts/cutover/copy_content.py --from SOURCE --to TARGET --check         compare only, write nothing
    python3 scripts/cutover/copy_content.py --from SOURCE --to TARGET --enquiries ID… the website enquiries the founder chose

SOURCE and TARGET are Supabase project references, reached through the command-line tool's own approved sign-in, so no
database password is needed or seen. For practice each may be a postgresql:// address on this machine.

What goes across is the fixed list in tables.json. The script stops, having changed nothing, when
  - the target already holds a school, a sign-in, a family or a child (so it can never write over a site in use);
  - a listed row points at a school, a person or anything else that stays behind;
  - the two databases do not have the same columns.
The rows wait in a private place in the target and go in together, in one step: all of them or none. Running it again
gives the same result. The saved AI keys and the WhatsApp account go across still sealed: they open only with the live
site's own keys, which stay in Vercel. Nothing here prints, opens or stores a row.
"""
import argparse
import json
import os
import pathlib
import re
import subprocess
import sys
import tempfile
import time

HERE = pathlib.Path(__file__).resolve().parent
PART = 400_000  # bytes of rows in one request
STAGE = 'move_stage'
PEOPLE = ['public.schools', 'public.users', 'public.students', 'public.parents', 'family.accounts', 'family.children', 'auth.users']


def q(text):
    return "'" + text.replace("'", "''") + "'"


def tool(args, **kw):
    """Supabase's command-line tool. The password named here is never used or sent: without one the tool would make itself
    a sign-in on the project first, and every question goes through the founder's approved sign-in anyway."""
    env = {**os.environ, 'DO_NOT_TRACK': '1', 'SUPABASE_TELEMETRY_DISABLED': '1', 'SUPABASE_DB_PASSWORD': 'not-used'}
    return subprocess.run(['supabase', *args, '--agent', 'no'], capture_output=True, text=True, env=env, **kw)


class Db:
    def __init__(self, where, folder):
        """`folder`: a private place where the tool remembers which project this is."""
        if where.startswith('postgresql://'):
            if not re.search(r'@(127\.0\.0\.1|localhost)[:/]', where):
                sys.exit('a postgresql:// address is for practice on this machine only: give the project reference instead')
            self.place = ['--db-url', where, '--workdir', folder]
        elif re.fullmatch(r'[a-z]{20}', where):
            self.place = ['--linked', '--workdir', folder]
            done = tool(['link', '--project-ref', where, '--workdir', folder, '--yes'], stdin=subprocess.DEVNULL)
            if done.returncode:
                sys.exit(f'stopped, nothing was changed: cannot reach project {where}: {reason(done.stderr)}')
        else:
            sys.exit(f'not a project reference: {where}')

    def ask(self, sql):
        """One statement, sent on standard input so that no row is ever written to a file or a command line."""
        for wait in (20, 40, 60, None):
            done = tool(['db', 'query', *self.place, '-o', 'json', '-f', '/dev/stdin'], input=sql)
            if wait is None or 'status 429' not in done.stderr:
                break
            time.sleep(wait)  # Supabase allows so many questions a minute
        if done.returncode:
            raise RuntimeError(f'the database refused: {reason(done.stderr)}')
        out = done.stdout.strip()
        return json.loads(out) if out.startswith('[') else []


def reason(said):
    """What went wrong, without the parts that repeat the question or the refused row."""
    lines = [line for line in said.splitlines() if line.strip() and 'Supabase CLI' not in line and 'regularly' not in line and 'workdir' not in line]
    return re.split(r'(\\n|\s)(LINE \d+|DETAIL:|CONTEXT:)', ' '.join(lines))[0][:500]


def rows_of(entry):
    return f"{entry['table']} x" + (f" where {entry['where']}" if entry.get('where') else '')


def fingerprints(db, entries):
    """Rows, size and one fingerprint for each table, whatever order its rows are kept in."""
    sql = ' union all '.join(
        f"select {q(e['table'])} as t, count(*)::int as n, coalesce(sum(octet_length(to_jsonb(x)::text)), 0)::bigint as bytes, "
        f"md5(coalesce(string_agg(md5(to_jsonb(x)::text), '' order by md5(to_jsonb(x)::text) collate \"C\"), '')) as print from {rows_of(e)}"
        for e in entries)
    return {r['t']: (int(r['n']), int(r['bytes']), r['print']) for r in db.ask(sql)}


def columns(db, entries):
    names = ', '.join(q(e['table']) + '::regclass' for e in entries)
    return {(r['t'], r['c']): r['kind'] for r in db.ask(
        "select c.relnamespace::regnamespace || '.' || c.relname as t, a.attname as c, format_type(a.atttypid, a.atttypmod) || a.attgenerated::text as kind "
        f"from pg_attribute a join pg_class c on c.oid = a.attrelid where c.oid in ({names}) and a.attnum > 0 and not a.attisdropped")}


def people(db):
    """Anyone already in the database: nothing may be written over them."""
    found = db.ask(' union all '.join(f"select {q(t)} as t, count(*)::int as n from {t}" for t in PEOPLE))
    return {r['t']: int(r['n']) for r in found if int(r['n']) > 0}


def pointing_out(db, entries):
    """Listed rows that point at a table which stays behind: a school, a person, a family's request."""
    names = ', '.join(q(e['table']) + '::regclass' for e in entries)
    links = db.ask(
        "select k.conrelid::regclass::text as r, c.relnamespace::regnamespace || '.' || c.relname as t, k.confrelid::regclass::text as goes_to, "
        "(select string_agg('x.' || quote_ident(a.attname) || ' is not null', ' and ') from pg_attribute a where a.attrelid = k.conrelid and a.attnum = any(k.conkey)) as filled "
        f"from pg_constraint k join pg_class c on c.oid = k.conrelid where k.contype = 'f' and k.conrelid in ({names}) and k.confrelid not in ({names})")
    if not links:
        return []
    by = {e['table']: e for e in entries}
    asked = ' union all '.join(
        f"select {q(l['t'] + ' to ' + l['goes_to'])} as link, count(*)::int as n from {l['t']} x where {l['filled']}"
        + (f" and ({by[l['t']]['where']})" if by[l['t']].get('where') else '') for l in links)
    return [f"{r['link']} ({r['n']} rows)" for r in db.ask(asked) if int(r['n']) > 0]


def loads(db, entries, sizes):
    """Every listed row as JSON text, in requests of about PART bytes: small tables together, a large one in parts."""
    small, held = [], 0
    for e in entries:
        rows, size, _ = sizes[e['table']]
        if rows and size > PART:
            for n in range(size // PART + 1):
                yield from ((e['table'], n, r['body']) for r in db.ask(
                    f"with r as (select to_jsonb(x) as j, (sum(octet_length(to_jsonb(x)::text)) over (order by x.ctid) - 1) / {PART} as part from {rows_of(e)}) "
                    f"select jsonb_agg(j)::text as body from r where part = {n}") if r['body'])
        elif rows:
            if held + size > PART:
                yield from together(db, small)
                small, held = [], 0
            small, held = [*small, e], held + size
    if small:
        yield from together(db, small)


def together(db, entries):
    asked = ' union all '.join(f"select {q(e['table'])} as t, jsonb_agg(to_jsonb(x))::text as body from {rows_of(e)}" for e in entries)
    return [(r['t'], 0, r['body']) for r in db.ask(asked) if r['body']]


def apply_sql(entries):
    """Everything in one step. The tables' own triggers rest meanwhile, so dates and history stay as they were; the links
    between tables are still checked. Rows the migrations had put there give way to the copied ones."""
    tables = 'array[' + ', '.join(q(e['table']) for e in entries) + ']'
    clear = '\n'.join(f"  delete from {rows_of(e) if e.get('only_these') else e['table']};" for e in reversed(entries))
    return f"""do $move$
declare
  t text;
  cols text;
  counter record;
begin
  foreach t in array {tables} loop
    execute 'alter table ' || t || ' disable trigger user';
  end loop;
{clear}
  foreach t in array {tables} loop
    select string_agg(quote_ident(a.attname), ', ' order by a.attnum) into cols
      from pg_attribute a where a.attrelid = t::regclass and a.attnum > 0 and not a.attisdropped and a.attgenerated = '';
    execute format('insert into %1$s (%2$s) overriding system value select %2$s from jsonb_populate_recordset(null::%1$s,
      (select coalesce(jsonb_agg(one), ''[]'') from {STAGE}.rows s, jsonb_array_elements(s.body) one where s.t = %3$L))', t, cols, t);
    -- A table that numbers its own rows goes on from the last number copied.
    for counter in select a.attname, pg_get_serial_sequence(t, a.attname) as seq from pg_attribute a
        where a.attrelid = t::regclass and a.attnum > 0 and not a.attisdropped and pg_get_serial_sequence(t, a.attname) is not null loop
      execute format('select setval(%L, coalesce(max(%I), 0) + 1, false) from %s', counter.seq, counter.attname, t);
    end loop;
  end loop;
  foreach t in array {tables} loop
    execute 'alter table ' || t || ' enable trigger user';
  end loop;
end $move$"""


def compare(source, target, entries):
    """The source's listed rows against everything the target holds in those tables."""
    whole = [e if e.get('only_these') else {'table': e['table']} for e in entries]
    a, b = fingerprints(source, entries), fingerprints(target, whole)
    wrong = 0
    for e in entries:
        (n, _, there), (m, _, here) = a[e['table']], b[e['table']]
        same = there == here
        wrong += not same
        print(f"{'same     ' if same else 'DIFFERENT'} {e['table']:<36} {n:>6} rows" + ('' if same else f', the new database has {m}'))
    print(f"{len(entries)} tables, {sum(v[0] for v in a.values())} rows: " + ('all the same' if not wrong else f'{wrong} DIFFERENT'))
    return wrong == 0


def move(source, target, entries, check):
    if check:
        return compare(source, target, entries)
    there = people(target)
    if there:
        sys.exit('stopped, nothing was changed: the new database already holds ' + ', '.join(f'{n} in {t}' for t, n in there.items()))
    one, other = columns(source, entries), columns(target, entries)
    if one != other:
        differ = sorted({f'{t}.{c}' for t, c in one.keys() | other.keys() if one.get((t, c)) != other.get((t, c))})
        sys.exit('stopped, nothing was changed: the two databases differ in ' + ', '.join(differ[:20]))
    out = pointing_out(source, entries)
    if out:
        sys.exit('stopped, nothing was changed: these rows point at something that stays behind: ' + '; '.join(out))
    zones = {db.ask("select current_setting('TimeZone') as z")[0]['z'] for db in (source, target)}
    if len(zones) > 1:
        sys.exit(f'stopped, nothing was changed: the databases keep different clocks: {zones}')
    sizes = fingerprints(source, entries)
    target.ask(f'drop schema if exists {STAGE} cascade')
    target.ask(f'create schema {STAGE}')
    try:
        target.ask(f'create table {STAGE}.rows (t text not null, part int not null, body jsonb not null, primary key (t, part))')
        waiting, held = [], 0
        for t, n, body in loads(source, entries, sizes):
            if waiting and held + len(body.encode()) > PART:
                target.ask(f'insert into {STAGE}.rows (t, part, body) values ' + ', '.join(waiting))
                waiting, held = [], 0
            waiting, held = [*waiting, f'({q(t)}, {n}, {q(body)}::jsonb)'], held + len(body.encode())
        if waiting:
            target.ask(f'insert into {STAGE}.rows (t, part, body) values ' + ', '.join(waiting))
        target.ask(apply_sql(entries))
    finally:
        target.ask(f'drop schema if exists {STAGE} cascade')
    return compare(source, target, entries)


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--from', dest='source', required=True)
    ap.add_argument('--to', dest='target', required=True)
    ap.add_argument('--check', action='store_true', help='compare only')
    ap.add_argument('--enquiries', nargs='+', metavar='ID', help='copy these website enquiries and their replies, nothing else')
    a = ap.parse_args()
    if a.source == a.target:
        sys.exit('the two databases are the same one')
    if a.enquiries:
        if not all(re.fullmatch(r'[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}', i) for i in a.enquiries):
            sys.exit('an enquiry is named by its id')
        these = 'lead_id in (' + ', '.join(q(i) for i in a.enquiries) + ')'
        entries = [{'table': t, 'where': these, 'only_these': True} for t in ('public.leads', 'public.lead_replies')]
    else:
        entries = json.loads((HERE / 'tables.json').read_text())['copy']
    with tempfile.TemporaryDirectory() as one, tempfile.TemporaryDirectory() as other:
        try:
            sys.exit(0 if move(Db(a.source, one), Db(a.target, other), entries, a.check) else 1)
        except RuntimeError as problem:
            sys.exit(f'stopped: {problem}')


if __name__ == '__main__':
    main()
