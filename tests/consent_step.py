"""Περνά την οθόνη αδειών στα τεστ που δεν την αφορούν."""
def accept(g, health=True, ai=True):
    g.wait_for_selector('.zCn [data-c=age16]')
    g.check('.zCn [data-c=age16]')
    if health: g.check('.zCn [data-c=health]')
    if ai: g.check('.zCn [data-c=ai]')
    g.click('.zCn .go'); g.wait_for_selector('.zCn', state='detached')
