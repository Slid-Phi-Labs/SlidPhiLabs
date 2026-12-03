# TeachAid — operator manual

Owner of the TeachAid learning app (`teachaid` repo). Host is
**suspended / not on sale / residual** — HTTP may answer; deploy ownership
is broken; not a sellable host. See [CHARTER.md](CHARTER.md).

## Run

```bash
cd SlidPhiLabs/agents/teachaid
python runner.py status
python runner.py verify
python runner.py audit
python runner.py deploy --by Corey --confirm
python runner.py ledger 5
python -m unittest tests.test_runner -v
```

`verify` runs `npm test`, `audit` runs the curriculum audit, `deploy`
re-runs tests then `fly deploy`s toward https://teachaid.fly.dev — and
refuses without `--by`, `--confirm`, and green tests. Do not treat a
successful HTTP response as a live commercial host.

## Layout

- `runner.py` — status, verify, audit, deploy, ledger.
- `scope.json` — warrant: repo dir, host URL, suspended plan, commands.
- `ledger.jsonl` — receipt per action. Auditability first.
