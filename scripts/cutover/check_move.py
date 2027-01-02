#!/usr/bin/env python3
"""Check the move to the new production database, before the switch and after it (docs/56, stages B and C; C723).

    python3 scripts/cutover/check_move.py before --old OLD --new NEW     is the new database ready?
    python3 scripts/cutover/check_move.py after  --old OLD --new NEW     does the live site work on it?

OLD and NEW are Supabase project references (for practice, postgresql:// addresses on this machine). Read-only: it opens
public pages and counts rows. It never signs in, and prints no name, no row and no secret.

`after` is run again and again while the founder tries each thing: a line says WAITING until the new database shows that
it happened. WRONG means go back to the old values if it is not understood within 15 minutes (docs/56, stage C).
"""
import argparse
import json
import sys
import tempfile
import time
import urllib.error
import urllib.request

from copy_content import HERE, Db, compare

ROOT = HERE.parent.parent
SITES = ['https://www.netcyberai.com', 'https://www.schoolingroot.com']
# What each page answers without a sign-in: a status, and where it sends the visitor.
PAGES = [('/login', 200, ''), ('/privacy', 200, ''), ('/family', 307, '/family/sign-in'), ('/app', 307, '/login'), ('/control', 307, '/login')]
# Supabase sets these itself, and they differ from one project to the next.
THEIRS = {'default_acl', 'event_trigger', 'extension'}

# What only happens when a person tries it: (what, how many the new database must show, the count).
TRIED = [
    ("the founder's own Control account exists", 1, "select count(*) from public.users where role = 'super_admin'"),
    ('the founder signs in with a second step', 1, "select count(*) from auth.mfa_factors where status::text = 'verified'"),
    ('a family has signed up with an emailed code', 1, 'select count(*) from family.accounts'),
    ('a child has been added', 1, 'select count(*) from family.children'),
    ('the tutor has answered', 1, "select count(*) from family.tutor_messages where role = 'tutor'"),
    ('a live call has been spoken', 1, 'select count(*) from family.day_counts where voice_seconds > 0'),
    ('a file has been stored', 1, 'select count(*) from storage.objects'),
    # No message can go out before the first school exists, so here the connection is tried.
    ('the WhatsApp connection was tested today and passed', 1, "select count(*) from public.whatsapp_credentials where enabled and test_ok and tested_at > now() - interval '1 day'"),
]

answers = {'ok': 0, 'WAITING': 0, 'WRONG': 0}


def say(answer, what, found=''):
    answers[answer] += 1
    print(f'{answer:<8} {what}' + (f' ({found})' if found != '' else ''), flush=True)


class Stay(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *_):
        return None


def page(url):
    """(status, where it sends the visitor, text)"""
    try:
        with urllib.request.build_opener(Stay).open(urllib.request.Request(url, headers={'User-Agent': 'move-check'}), timeout=20) as r:
            return r.status, '', r.read().decode('utf-8', 'replace')
    except urllib.error.HTTPError as e:
        return e.code, e.headers.get('Location') or '', e.read().decode('utf-8', 'replace')
    except OSError as e:
        return 0, '', str(e)


def one(db, sql):
    return int(db.ask(f'select ({sql})::int as n')[0]['n'])


def before(old, new):
    files = len(list((ROOT / 'supabase' / 'migrations').glob('*.sql')))
    rows = one(new, 'select count(*) from supabase_migrations.schema_migrations')
    say('ok' if rows == files else 'WRONG', 'every migration is in', f'{rows} of {files}')
    snapshot = (ROOT / 'scripts' / 'catalog_snapshot.sql').read_text()
    a, b = ({r['cat']: (r['n'], r['h']) for r in db.ask(snapshot)} for db in (old, new))
    for kind in sorted(a.keys() | b.keys()):
        if a.get(kind) != b.get(kind):
            if kind in THEIRS:
                print(f'look     {kind} differs; these are mostly Supabase\'s own')
            else:
                say('WRONG', f'the two databases are built alike: {kind}', f'{a.get(kind, (0,))[0]} and {b.get(kind, (0,))[0]}')
        elif kind not in THEIRS:
            say('ok', f'built alike: {kind}', a[kind][0])
    say('ok' if compare(old, new, json.loads((HERE / 'tables.json').read_text())['copy']) else 'WRONG', 'the content is the same')
    for r in new.ask((HERE / 'readiness.sql').read_text()):
        say('ok' if r['answer'] == 'ok' else 'WRONG', r['what'], r['found'])


def after(old, new, sites):
    for site in sites:
        for path, status, to in PAGES:
            got, sent, _ = page(site + path)
            say('ok' if got == status and sent.split('?')[0].endswith(to) else 'WRONG', site + path, got)
    got, _, text = page(sites[0] + '/api/health')
    health = json.loads(text) if text.startswith('{') else {}
    checks = health.get('checks', {})
    for part in ('database', 'jobs', 'storage'):
        say('ok' if checks.get(part) == 'ok' else 'WRONG', f'the live site\'s {part}', checks.get(part, f'no answer, {got}'))
    print(f"         version {health.get('commit', 'unknown')}")
    # The health page has just used the live site's database, so its connection must be on the new one.
    here, there = (one(db, "select count(*) from pg_stat_activity where usename = 'app_backend'") for db in (new, old))
    say('ok' if here else 'WRONG', 'the live site is connected to the new database', here)
    # Previews may still use the old one, and a closed connection lingers for some minutes: so this waits, it does not fail.
    say('ok' if not there else 'WAITING', 'nothing is connected to the old one', there)
    say('ok' if one(new, "select count(*) from cron.job_run_details where status = 'succeeded' and start_time > now() - interval '5 minutes'") else 'WAITING', 'the clock of the scheduled jobs runs')
    say('ok' if one(new, "select count(*) from public.jobs where status = 'succeeded' and completed_at > now() - interval '30 minutes'") else 'WAITING', 'the live site has done a scheduled job')
    dead = one(new, "select count(*) from public.jobs where status = 'dead'")
    say('ok' if not dead else 'WRONG', 'no scheduled job has failed for good', dead)
    tests = one(new, 'select count(*) from public.schools where is_test_fixture')
    say('ok' if not tests else 'WRONG', 'no demo school', tests)
    for what, least, sql in TRIED:
        n = one(new, sql)
        say('ok' if n >= least else 'WAITING', what, n)


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('when', choices=['before', 'after'])
    ap.add_argument('--old', required=True)
    ap.add_argument('--new', required=True)
    ap.add_argument('--site', action='append', help='the live addresses (both websites when left out)')
    a = ap.parse_args()
    if a.old == a.new:
        sys.exit('the two databases are the same one')
    began = time.time()
    with tempfile.TemporaryDirectory() as one_, tempfile.TemporaryDirectory() as other:
        try:
            old, new = Db(a.old, one_), Db(a.new, other)
            before(old, new) if a.when == 'before' else after(old, new, a.site or SITES)
        except RuntimeError as problem:
            sys.exit(f'stopped: {problem}')
    print(f"\n{answers['ok']} ok, {answers['WAITING']} waiting, {answers['WRONG']} wrong, in {time.time() - began:.0f} s")
    sys.exit(1 if answers['WRONG'] else 2 if answers['WAITING'] else 0)


if __name__ == '__main__':
    main()
