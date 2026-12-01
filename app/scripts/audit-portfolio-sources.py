"""Reconcile the owner's Drive trade exports with every published equity point.

Raw exports stay in .qa/portfolio-sources (excluded from deployment). Only
source IDs, hashes, aggregate methodology and reconciliation results publish.
"""
import csv
import datetime as dt
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE_IDS = {
    'orb31': ['1nNhgJgAAHdlED_2w197J6KetkCrPWP3-', '1FZfUfaACvOfbh6NRTw6d2_1DqgpXLqVt'],
    'orb41': ['1kiDbfaLhlioTPJoL1rmo0xP8xIJcb08l', '102NX6ctgF8IgFTm_Lg1hclHKZasn81Sz'],
    'pivots': ['1OLgg5IsICFYrVwnNbPynoUIK-0fRWH1g', '1FZNCD9cWj7uR1zR1XUl3wzOBV4hIHFKo'],
    'quantpivot': ['1dVBRQz2Jo-Puw5NobvsFjLOY8c9TM5b2', '1VnM84h80AaDadv7Vu-RU8A-m9NAWGbAP'],
}

def money(value):
    return round(float(value.replace('$', '').replace(',', '').replace('(', '-').replace(')', '')), 2)

def date(value):
    return dt.datetime.strptime(value, '%m/%d/%Y %I:%M:%S %p')

equity = json.loads((ROOT / 'lib/backtest-equity.json').read_text())
reports = {}
for strategy, source_ids in SOURCE_IDS.items():
    reports[strategy] = {}
    for basis, source_id in zip(['gross', 'net'], source_ids):
        path = ROOT / '.qa/portfolio-sources' / f'{strategy}-{basis}.csv'
        rows = list(csv.DictReader(path.open()))
        assert all(row['Account'] == 'Backtest' for row in rows)
        points = [[date(row['Exit time']).strftime('%-m/%-d/%Y'), money(row['Cum. net profit'])] for row in rows]
        assert points == equity[f'{strategy}_{basis}'], f'{strategy}/{basis}: source equity mismatch'
        pnl = [money(row['Profit']) for row in rows]
        assert abs(sum(pnl) - points[-1][1]) < .011
        assert [date(row['Exit time']) for row in rows] == sorted(date(row['Exit time']) for row in rows)
        reports[strategy][basis] = {
            'fileId': source_id,
            'normalizedCsvSha256': hashlib.sha256(path.read_bytes()).hexdigest(),
            'trades': len(rows),
            'firstExit': date(rows[0]['Exit time']).date().isoformat(),
            'lastExit': date(rows[-1]['Exit time']).date().isoformat(),
            'pnl': points[-1][1],
            'commission': round(sum(money(row['Commission']) for row in rows), 2),
            'averageHoldingMinutes': round(sum((date(row['Exit time']) - date(row['Entry time'])).total_seconds() / 60 for row in rows) / len(rows), 2),
            'quantityRange': [min(int(row['Qty']) for row in rows), max(int(row['Qty']) for row in rows)],
            'matchedEquityPoints': len(points),
        }
result = {
    'source': 'Owner-supplied TradeX algorithm research folder, original NinjaTrader trade CSV exports',
    'sourceUrl': 'https://drive.google.com/drive/folders/1kSbnoXhrHKxD5kiakMiQbtNMe_B22ni3',
    'checkedAt': '2026-09-28',
    'equitySha256': hashlib.sha256((ROOT / 'lib/backtest-equity.json').read_bytes()).hexdigest(),
    'reports': reports,
    'limits': [
        'Hypothetical backtests, not live performance, payouts or predictions.',
        'Net means after the commissions in each export. Slippage is not modeled.',
        'Sizing and test windows differ. Curves are individual reports, not a combined portfolio return.',
        'Dollar P&L, not percentage returns. No common capital base is supplied.',
        'Drawdown is calculated from closed trades and a zero-P&L origin, not intratrade equity.',
        'Original exports reconcile with the chart data. Source authenticity and real-world execution are not independently verified.',
        'Research version names do not confirm the currently installed Founder Pro configuration.',
    ],
}
for path in [ROOT / 'lib/portfolio-provenance.json', ROOT / 'public/data/portfolio-provenance.json']:
    path.write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps({'status': 'passed', 'series': 8, 'matchedPoints': sum(r[b]['trades'] for r in reports.values() for b in ['net', 'gross']), 'strategies': list(reports)}))
