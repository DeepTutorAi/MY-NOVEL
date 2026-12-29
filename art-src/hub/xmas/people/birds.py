# Gull and pigeon, drawn by hand: at this size a puppet would only be a smudge. Each frame: rows of letters, then the anchor (x, y):
# standing birds the ground under the feet, flying ones the middle of the body.
INK = dict(k="ink", s="slate", i="indigo", h="haze", m="mist", w="white", a="amber", c="coral", t="teal", p="peri")
G = {
 "gull.fly": (7, {"m": [("..h.......... ..mm......... ...mm........ ...hmmm...... mm..mmmwww... .mwwwwwwwkw.. ..hmmmmwwwaa.", 6, 5), ("hmm.......... .hmmmm....... mm.hmmmwww... .mwwwwwwwkw.. ..hmmmmwwwaa.", 6, 3), ("mm.....www... .mwwwwwwwkw.. ..mmmmwwwwaa. ..hmmm....... .hmm......... .hm..........", 6, 1), ("mm.....www... .mwwwwwwwkw.. hmmmmmwwwwaa. .hhmmm.......", 6, 1)],
                  "s": [(".h..... .mm.... m.mmww. .wwwwka ..hmm..", 3, 3), ("hmm.... m.mmww. .wwwwka ..hmm..", 3, 2), ("m...ww. .mmwwka ..mmm.. .hm....", 3, 1), ("m...ww. hmmwwka .hmmm..", 3, 1)]}),
 "gull.stand": (.8, {"m": [("....www.. ....wwkw. ....wwwaa .hmmwww.. hmmmmww.. shhmmw... ...a.a...", 4, 6), ("......... ...www... ...wwkw.. .hmmwwaa. hmmmmww.. shhmmw... ...a.a...", 4, 6)], "s": [("..ww. ..wka hmww. shm.. ..a..", 2, 4), ("..... .wwk. hmwwa shm.. ..a..", 2, 4)]}),
 "pigeon.fly": (9, {"m": [("..ss...... ..shs..... ...shs.... ss.hhhiii. .shhhhtiik ..sshhs...", 5, 4), ("sss....... .shhhs.... ss.hhhiii. .shhhhtiik ..sshhs...", 5, 3), ("ss...hiii. .shhhhtiik ..shhhs... ..shhs.... ...ss.....", 5, 1), ("ss...hiii. .shhhhtiik sshhhhs... .sss......", 5, 1)], "s": [(".s... .hs.. shhti .hhs.", 2, 2), ("shs.. shhti .hhs.", 2, 1), ("s.hti .hhs. ..h..", 2, 1), ("s.hti shhs.", 2, 0)]}),
 "pigeon.peck": (3, {"m": [("....iii. ....iik. ..hhtt.. .hhhhs.. shhhss.. ss.c.c..", 4, 5), ("........ ...hhiii .hhhhtik shhhss.. ss.c.c..", 4, 4), ("..hhh... .hhhhs.. shhhsti. ss.c.cik", 4, 3)], "s": [("..ti hhhi shs. .c..", 2, 3), (".... hhti shsi .c..", 2, 3), (".hh. shhi .c.i", 2, 2)]}),
 "pigeon.stand": (1, {"m": [("....iii. ....iik. ..hhtt.. .hhhhs.. shhhss.. ss.c.c..", 4, 5)], "s": [("..ti hhhi shs. .c..", 2, 3)]}),
}
