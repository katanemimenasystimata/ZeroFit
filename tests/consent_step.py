"""Περνά την οθόνη αδειών στα τεστ που δεν την αφορούν."""
def accept(g, health=True, ai=True):
    g.wait_for_selector('.zP [data-c=age16]')
    g.check('.zP [data-c=age16]')
    if health: g.check('.zP [data-c=health]')
    if ai: g.check('.zP [data-c=ai]')
    g.click('.zP .go'); g.wait_for_selector('.zP', state='detached')
