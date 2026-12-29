# Ses olayları: E = efekt.py (sesler), koy(ses, saniye, seviye[, kanal]), mz = müzik kanalı, kes = sahne başlangıçları (sn)
def kur(E, koy, mz, kes, B):
    F = 1 / B['fps']; son = B['toplam'] * F; kap = B['kapanis'] * F
    koy(E.oda_sesi(son), 0, .018); koy(E.muzik(kes['f1']), 0, .17, mz)
    for q in B['kes']:
        if q.get('gecis') == 'goz': koy(E.kapak(), q['bas'] * F - .12, .5)
    koy(E.vus(), kes['a2'] - .02, .10); koy(E.para(), kes['a2'] + 15 * F, .34)
    koy(E.vus(.4), kes['b2'], .12); koy(E.pat(), kes['b2'] + 11 * F, .5); koy(E.para(1.06), kes['b2'] + 12 * F, .26); koy(E.pat(), kes['b2'] + 24 * F, .3)
    for i in range(9): koy(E.kagit(), kes['c2'] + i * .16, .10); koy(E.para(1 + .03 * (i % 5), .4), kes['c2'] + .05 + i * .19, .10)
    koy(E.bum(), kes['d1'], .55); koy(E.vus(.7), kes['d1'] - .3, .14); koy(E.para(.94), kes['d1'] + 14 * F, .26)
    n = (kes['e2'] - kes['e1']) / F
    for i in range(15): koy(E.pop(1 + i * .05), kes['e1'] + (4 + i * (n - 8) / 15) * F, .20)
    for i in range(20): koy(E.para(.9 + .02 * i, .3), kes['e2'] + (6 + i * 2) * F, .075)
    koy(E.bum(), kes['e2'], .3); koy(E.para(1.0), kes['e2'] + 46 * F, .28)
    koy(E.pat(), kes['f1'], .55); koy(E.ugultu(kes['g1'] - kes['f1'] + .3), kes['f1'], .13)
    for i in range(15): koy(E.pop(.7 + i * .03), kes['f2'] + max(0, i - 4) * F, .07)
    koy(E.pat(), kes['f2'] + 22 * F, .5)
    koy(E.kalp(), kes['f3'] + .05, .5); koy(E.kalp(), kes['f3'] + .7, .5)
    koy(E.ugultu(kap - kes['g1']), kes['g1'], .15); koy(E.vus(.6), kes['g1'] + .85, .16)
    for i in range(3): koy(E.kalp(), kes['g1'] + .6 + i * .8, .35)
    koy(E.kapak(), kap - .1, .8); koy(E.para(), kap + .45, .55)
