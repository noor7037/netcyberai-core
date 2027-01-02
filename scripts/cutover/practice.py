#!/usr/bin/env python3
"""Practise the move to a new production database, on this machine only (docs/56, stage A; C723).

    python3 scripts/cutover/practice.py --work DIR                         build a new database from the migrations
    python3 scripts/cutover/practice.py --work DIR --content-from URL      then copy the content of another practice
                                                                           database into it and check that it is ready
    python3 scripts/cutover/practice.py --work DIR --stop                  stop it and delete DIR/pg and DIR/data

It makes a private Postgres 17 in DIR, shapes it like an empty Supabase project (stand_in.sql), and lets the same
command-line tool that will be used on the day apply every migration. Then it writes DIR/catalog.json, one fingerprint
per kind of database object, to compare with the test database (scripts/catalog_snapshot.sql).

It cannot reach any real database: it only ever connects to the server it has just started, on 127.0.0.1. Three
extensions Supabase adds (pg_cron, pg_net, supabase_vault) are empty stand-ins: jobs are listed, never run, and nothing
is sent over the network.
"""
import argparse
import json
import os
import pathlib
import shutil
import subprocess
import sys
import time

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent

CRON = """
create schema cron;
create table cron.job (jobid bigserial primary key, schedule text not null, command text not null,
  nodename text not null default 'localhost', nodeport int not null default 5432, database text not null default current_database(),
  username text not null default session_user, active boolean not null default true, jobname text);
create unique index jobname_username_uniq on cron.job (jobname, username);
create table cron.job_run_details (jobid bigint, runid bigserial primary key, job_pid int, database text, username text,
  command text, status text, return_message text, start_time timestamptz, end_time timestamptz);
create function cron.schedule(job_name text, schedule text, command text) returns bigint language sql security definer as $$
  insert into cron.job (jobname, schedule, command) values ($1, $2, $3)
  on conflict (jobname, username) do update set schedule = excluded.schedule, command = excluded.command returning jobid $$;
create function cron.unschedule(job_name text) returns boolean language sql security definer as $$
  with gone as (delete from cron.job j where j.jobname = $1 returning 1) select exists (select 1 from gone) $$;
grant usage on schema cron to postgres with grant option;
grant all on all tables in schema cron to postgres with grant option;
"""
NET = """
create schema net;
create function net.http_post(url text, body jsonb default '{}', params jsonb default '{}', headers jsonb default '{}',
  timeout_milliseconds int default 5000) returns bigint language sql as $$ select 0::bigint $$;
grant usage on schema net to public, postgres, anon, authenticated, service_role;
"""
VAULT = """
create table vault.secrets (id uuid primary key default gen_random_uuid(), name text unique, description text not null default '',
  secret text not null, key_id uuid, nonce bytea, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create view vault.decrypted_secrets as select id, name, description, secret, secret as decrypted_secret, key_id, nonce, created_at, updated_at from vault.secrets;
create function vault.create_secret(new_secret text, new_name text default null, new_description text default '', new_key_id uuid default null)
  returns uuid language sql security definer as $$ insert into vault.secrets (secret, name, description) values ($1, $2, $3) returning id $$;
create function vault.update_secret(secret_id uuid, new_secret text default null, new_name text default null, new_description text default null, new_key_id uuid default null)
  returns void language sql security definer as $$ update vault.secrets s set secret = coalesce($2, s.secret), name = coalesce($3, s.name),
  description = coalesce($4, s.description), updated_at = now() where s.id = $1 $$;
grant usage on schema vault to postgres with grant option;
grant usage on schema vault to service_role;
grant select, delete, truncate, references on vault.secrets, vault.decrypted_secrets to postgres with grant option;
"""
# name: (version on the test project, schema line of the control file, script)
STAND_INS = {
    'pg_cron': ('1.6.4', "schema = pg_catalog\nrelocatable = false", CRON),
    'pg_net': ('0.20.4', "relocatable = true", NET),
    'supabase_vault': ('0.3.1', "schema = vault\nrelocatable = false", VAULT),
}


def run(cmd, **kw):
    done = subprocess.run([str(c) for c in cmd], capture_output=True, text=True, **kw)
    if done.returncode:
        sys.exit(f"failed: {' '.join(str(c) for c in cmd[:4])} …\n{done.stdout[-3000:]}\n{done.stderr[-3000:]}")
    return done.stdout


class Practice:
    def __init__(self, work, port):
        self.work, self.port = pathlib.Path(work).resolve(), port
        self.pg, self.data = self.work / 'pg', self.work / 'data'

    def bin(self, name):
        return next(self.pg.glob(f'**/bin/{name}'))

    def url(self, db='postgres', user='postgres'):
        return f'postgresql://{user}@127.0.0.1:{self.port}/{db}?sslmode=require'

    def psql(self, sql, user='postgres', db='postgres'):
        return run([self.bin('psql'), self.url(db, user), '-XqAt', '-v', 'ON_ERROR_STOP=1', '-f', '-'], input=sql)

    def install(self, source):
        """A private copy, so the stand-in extensions are never added to the Postgres this machine uses. Postgres finds
        its files from where its program stands, so the three folders keep their places to one another."""
        ask = lambda program, what: pathlib.Path(run([program, what]).strip())
        folders = [ask(source / 'bin' / 'pg_config', w) for w in ('--bindir', '--sharedir', '--pkglibdir')]
        top = pathlib.Path(os.path.commonpath(folders))
        if not self.pg.exists():
            for folder in folders:
                shutil.copytree(folder, self.pg / folder.relative_to(top))
        share = ask(self.bin('pg_config'), '--sharedir')
        if self.pg not in share.resolve().parents:
            sys.exit(f'the private copy still points at {share}: nothing was changed')
        for name, (version, where, script) in STAND_INS.items():
            (share / 'extension' / f'{name}.control').write_text(f"default_version = '{version}'\n{where}\ntrusted = true\n")
            (share / 'extension' / f'{name}--{version}.sql').write_text(script)

    def start(self):
        if not self.data.exists():
            run([self.bin('initdb'), '-D', self.data, '-U', 'supabase_admin', '-A', 'trust', '-E', 'UTF8', '--locale=en_US.UTF-8',
                 '--locale-provider=icu', '--icu-locale=en-US', '--no-sync'])
            # The command-line tool talks to a server only over TLS, so this one has a certificate of its own.
            run(['openssl', 'req', '-new', '-x509', '-days', '30', '-nodes', '-subj', '/CN=127.0.0.1',
                 '-keyout', self.data / 'server.key', '-out', self.data / 'server.crt'])
            (self.data / 'server.key').chmod(0o600)
        run([self.bin('pg_ctl'), '-D', self.data, '-w', '-l', self.work / 'server.log', '-o',
             f"-c timezone=UTC -c listen_addresses=127.0.0.1 -c port={self.port} -c unix_socket_directories='' -c ssl=on -c fsync=off -c shared_buffers=128MB", 'start'],
            env={**os.environ, 'LC_ALL': 'en_US.UTF-8'})

    def stop(self):
        if (self.data / 'postmaster.pid').exists():
            run([self.bin('pg_ctl'), '-D', self.data, '-w', '-m', 'immediate', 'stop'])


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--work', required=True)
    ap.add_argument('--port', type=int, default=54517)
    ap.add_argument('--postgres', default='/opt/homebrew/opt/postgresql@17', help='the Postgres 17 to copy')
    ap.add_argument('--content-from', metavar='URL', help='a practice database on this machine that holds the content')
    ap.add_argument('--stop', action='store_true')
    a = ap.parse_args()
    p = Practice(a.work, a.port)
    # Only what an earlier practice made is ever deleted: a folder that merely has the same name is left alone.
    for folder, mark in ((p.data, 'PG_VERSION'), (p.pg, '**/bin/initdb')):
        if folder.exists() and not any(folder.glob(mark)):
            sys.exit(f'stopped, nothing was changed: {folder} was not made by this script; choose another --work folder')
    p.stop()
    shutil.rmtree(p.data, ignore_errors=True)
    if a.stop:
        shutil.rmtree(p.pg, ignore_errors=True)
        return print('stopped')
    p.work.mkdir(parents=True, exist_ok=True)
    p.install(pathlib.Path(a.postgres).resolve())
    p.start()
    p.psql((HERE / 'stand_in.sql').read_text(), user='supabase_admin')
    began = time.time()
    run(['supabase', 'db', 'push', '--db-url', p.url(), '--include-all', '--yes', '--workdir', ROOT],
        env={**os.environ, 'DO_NOT_TRACK': '1', 'SUPABASE_TELEMETRY_DISABLED': '1'})
    applied = int(p.psql('select count(*) from supabase_migrations.schema_migrations'))
    files = len(list((ROOT / 'supabase' / 'migrations').glob('*.sql')))
    rows = [line.split('|') for line in p.psql((ROOT / 'scripts' / 'catalog_snapshot.sql').read_text()).splitlines()]
    (p.work / 'catalog.json').write_text(json.dumps({r[0]: [int(r[1]), r[2]] for r in rows}, indent=1))
    print(f'{applied} of {files} migrations applied in {time.time() - began:.0f} s; {len(rows)} kinds of object written to {p.work}/catalog.json')
    if applied != files:
        sys.exit(1)
    if a.content_from:
        p.psql((HERE / 'jobs_clock.sql').read_text())
        for step in (['copy_content.py', '--from', a.content_from, '--to', p.url()], ['check_move.py', 'before', '--old', a.content_from, '--new', p.url()]):
            done = subprocess.run([sys.executable, HERE / step[0], *step[1:]], capture_output=True, text=True)
            (p.work / f'{step[0][:-3]}.txt').write_text(done.stdout)
            print(f"{step[0]}: {(done.stdout or done.stderr).strip().splitlines()[-1]}")
            if done.returncode:
                sys.exit(1)


if __name__ == '__main__':
    main()
