const OUTILS = {
  tour: [
    { n: 1, nom: 'Ébauche extérieure', type: 'ebauche' },
    { n: 2, nom: 'Finition extérieure', type: 'finition' },
    { n: 3, nom: 'Gorge / tronçonnage', type: 'gorge', w: 3 },
    { n: 4, nom: 'Filetage ext. 60°', type: 'filetage' },
    { n: 5, nom: 'Foret', type: 'foret', d: 16 },
    { n: 6, nom: 'Alésage', type: 'alesage', int: true, d: 12 }
  ],
  fraise: [
    { n: 1, nom: 'Fraise 2 tailles', type: 'plate', d: 10 },
    { n: 2, nom: 'Fraise 2 tailles', type: 'plate', d: 6 },
    { n: 3, nom: 'Fraise boule', type: 'boule', d: 6 },
    { n: 4, nom: 'Foret', type: 'foret', d: 8 },
    { n: 5, nom: 'Foret à pointer 90°', type: 'pointe', d: 10 },
    { n: 6, nom: 'Fraise à surfacer', type: 'plate', d: 50 },
    { n: 8, nom: 'Fraise 2 tailles', type: 'plate', d: 16 }
  ],
  coupe: []
};
const BRUTS = { tour: { d: 50, l: 80, sur: 1, di: 0 }, fraise: { x: 120, y: 80, z: 25 }, coupe: { x: 120, y: 80, z: 6, saignee: 1.5 } };
const EXEMPLES = {
tour: [
['Axe fileté M20 : G71, G70, G76', `O0001 (AXE FILETE M20X2)
G21 G40 G97 G99
G28 U0 W0
T0101 (EBAUCHE)
G50 S2500
G96 S180 M03
G00 X54. Z0. M08
G01 X-2. F0.15 (DRESSAGE : 2 FOIS LE RAYON DE BEC SOUS L AXE)
G00 X52. Z2.
G71 U2. R0.5
G71 P10 Q20 U0.4 W0.1 F0.25
N10 G00 X16.
G01 Z0. F0.1
X20. Z-2.
Z-25.
X26.
G03 X32. Z-28. R3.
G01 Z-42.
X40. Z-50.
N20 Z-60.
G28 U0 W0
T0202 (FINITION)
G96 S220 M03
G00 G42 X52. Z2. (CORRECTION DU RAYON DE BEC)
G70 P10 Q20
G00 G40 X54.
G28 U0 W0
T0303 (GORGE 3 MM)
G97 S800 M03
G00 X34. Z-25.
G01 X16. F0.08
G04 X0.5
G00 X34.
G28 U0 W0
T0404 (FILETAGE)
G97 S800 M03
G00 X24. Z5.
G76 P020060 Q50 R0.05
G76 X17.546 Z-23. P1227 Q350 F2.
G28 U0 W0
M05 M09
M30`],
['Perçage et alésage : G74, G71 intérieur', `O0002 (BAGUE ALESEE)
G21 G40 G97 G99
G28 U0 W0
T0101 (DRESSAGE)
G50 S2500
G96 S180 M03
G00 X54. Z0. M08
G01 X-1. F0.15
G28 U0 W0
T0505 (FORET D16)
G97 S700 M03
G00 X0. Z3.
G74 R1.
G74 Z-50. Q8000 F0.12
G28 U0 W0
T0606 (ALESAGE)
G96 S140 M03
G00 X15. Z2.
G71 U1.5 R0.5
G71 P10 Q20 U-0.3 W0.1 F0.15
N10 G00 X36.
G01 Z0. F0.08
X34. Z-1.
Z-15.
X25.
N20 Z-35.
G70 P10 Q20
G00 Z5.
G28 U0 W0
M05 M09
M30`],
['Débutant : G90, G94, G75', `O0003 (CYCLES SIMPLES)
G21 G40 G97 G99
G28 U0 W0
T0101
S1200 M03
G00 X54. Z2. M08
G94 X-1. Z0.5 F0.15 (DRESSAGE)
Z0.
G90 X46. Z-45. F0.25 (CHARIOTAGE)
X42.
X38. Z-30.
X34.
X30.
G28 U0 W0
T0303
S800 M03
G00 X32. Z-18. (GORGE LARGE)
G75 R0.5
G75 X22. Z-25. P2000 Q2500 F0.08
G28 U0 W0
M05 M09
M30`],
['Macro B : bout elliptique', `O0004 (ELLIPSE PAR MACRO B)
G21 G40 G97 G99
G28 U0 W0
T0101
G50 S2500
G96 S180 M03
G00 X52. Z2. M08
#1=25. (DEMI-AXE Z)
#2=18. (DEMI-AXE X)
G71 U2. R0.5
G71 P10 Q20 U0.4 W0.1 F0.25
N10 G00 X0.
G01 Z0. F0.1
#3=0 (ANGLE)
WHILE [#3 LE 90] DO1
X[2*#2*SIN[#3]] Z[#1*COS[#3]-#1]
#3=#3+3
END1
N20 G01 Z-45.
G28 U0 W0
T0202
G96 S220 M03
G00 X52. Z2.
G70 P10 Q20
G28 U0 W0
M05 M09
M30`]
],
fraise: [
['Plaque : surfaçage, G41, poche, G83', `O0101 (PLAQUE)
G21 G17 G40 G49 G80 G90
G91 G28 Z0.
G90 G54
T6 M06 (SURFACAGE D50)
S1200 M03
G00 X-32. Y20. M08
G43 H6 Z10.
Z-1.
G01 X152. F700
G00 Y60.
G01 X-32.
G00 Z50.
T8 M06 (CONTOUR D16)
S1800 M03
G00 X-20. Y-20.
G43 H8 Z10.
#1=-6.
WHILE [#1 GE -11.] DO1
G00 X-20. Y-20.
Z#1
M98 P1100
#1=#1-5.
END1
G00 Z50.
T1 M06 (POCHE D10)
S2500 M03
G00 X64. Y40.
G43 H1 Z5.
G01 Z-1. F200
G03 I-4. Z-3. F400
G03 I-4. Z-5.
G03 I-4. Z-7.
G03 I-4.
G01 X68.
G03 I-8.
G01 X73.
G03 I-13.
G01 X60. Y40.
G00 Z50.
T5 M06 (POINTAGE)
S2000 M03
G00 X20. Y20.
G43 H5 Z10.
G99 G81 Z-3.5 R2. F150
X100.
Y60.
X20.
G80 G00 Z50.
T4 M06 (PERCAGE D8)
S1500 M03
G00 X20. Y20.
G43 H4 Z10.
G99 G83 Z-28. R2. Q5. F180
X100.
Y60.
X20.
G80
G91 G28 Z0.
M05 M09
M30

O1100 (CONTOUR EXTERIEUR)
G01 G41 D8 X5. Y-12. F450
Y65.
G02 X15. Y75. R10.
G01 X105.
G02 X115. Y65. R10.
G01 Y15.
G02 X105. Y5. R10.
G01 X15.
G02 X5. Y15. R10.
G01 Y30.
G40 X-20.
M99`],
['Macro B : perçages sur un cercle', `O0102 (CERCLE DE TROUS)
G21 G17 G40 G49 G80 G90
G91 G28 Z0.
G90 G54
T4 M06
S1500 M03
G00 X60. Y40. M08
G43 H4 Z10.
#1=60. (CENTRE X)
#2=40. (CENTRE Y)
#3=28. (RAYON)
#4=8 (NOMBRE)
#5=0
G99 G83 X60. Y40. Z-28. R2. Q6. F180
WHILE [#5 LT #4] DO1
#6=360/#4*#5
X[#1+#3*COS[#6]] Y[#2+#3*SIN[#6]]
#5=#5+1
END1
G80 G00 Z50.
T2 M06 (RAINURE D6)
S3000 M03
G00 X75. Y40.
G43 H2 Z5.
G01 Z0. F150
G03 I-15. Z-2. F350
G03 I-15. Z-4.
G03 I-15.
G00 Z50.
G91 G28 Z0.
M05 M09
M30`],
['Surface 3D ondulée : fraise boule', `O0103 (VAGUES)
G21 G17 G40 G49 G80 G90
G91 G28 Z0.
G90 G54
T3 M06
S5000 M03
G00 X-5. Y0. M08
G43 H3 Z5.
#2=0 (Y)
WHILE [#2 LE 80] DO1
G00 X-5. Y#2
G01 Z-5. F1500
#1=-5
WHILE [#1 LE 125] DO2
G01 X#1 Z[-5.+3.*SIN[#1*6]*COS[#2*4.5]]
#1=#1+2
END2
G00 Z5.
#2=#2+1.5
END1
G91 G28 Z0.
M05 M09
M30`]
],
coupe: [
['Bride : trous puis contour', `O0201 (BRIDE)
G21 G17 G40 G90
G54
(TROU CENTRAL D30)
G00 X60. Y40.
M03
G04 P500
G41 G01 X75. F1800
G03 I-15.
G40 G01 X72.
M05
(4 TROUS D8)
#1=0
WHILE [#1 LT 4] DO1
#2=60+27*COS[45+90*#1]
#3=40+27*SIN[45+90*#1]
G00 X#2 Y#3
M03
G04 P500
G41 G01 X[#2+4] F1500
G03 I-4.
G40 G01 X#2
M05
#1=#1+1
END1
(CONTOUR D76, OUTIL A GAUCHE)
G00 X16. Y40.
M03
G04 P500
G41 G01 X22. F1800
G02 I38.
G40 G01 X18.
M05
G00 X0. Y0.
M30`]
]
};
const CODES = {
tour: [['G00','Déplacement rapide'],['G01','Avance en ligne droite'],['G02 / G03','Arc horaire / anti-horaire, avec R ou I K'],['G40 G41 G42','Correction du rayon de bec : annulée, à gauche, à droite (R et T du correcteur ; G42 pour un outil extérieur qui va vers le mandrin)'],['G04','Temporisation : X ou U en secondes, P en ms'],['G20 / G21','Pouces / millimètres'],['G28','Retour à l’origine machine'],['G32','Filetage simple passe'],['G50','Limite de vitesse (S) ou décalage d’origine'],['G54 à G59','Origines pièce'],['G70','Finition du profil P à Q'],['G71 / G72','Ébauche en chariotage / en dressage'],['G73','Ébauche par répétition du profil'],['G74 / G75','Débourrage en Z / en X (gorges)'],['G76','Filetage en plusieurs passes'],['G90 / G94','Cycle simple de chariotage / dressage'],['G92','Cycle simple de filetage'],['G96 / G97','Vitesse de coupe constante / tr/min'],['G98 / G99','Avance en mm/min / mm/tr'],['T0101','Outil 1 avec correcteur 1'],['U, W','Déplacements relatifs en X et Z']],
fraise: [['G00','Déplacement rapide'],['G01','Avance en ligne droite'],['G02 / G03','Arc ou hélice, avec R ou I J K'],['G17 G18 G19','Choix du plan XY, ZX, YZ'],['G28','Retour à l’origine machine'],['G40 G41 G42','Correction de rayon : annulée, à gauche, à droite (D)'],['G43 / G49','Correction de longueur (H) / annulée'],['G54 à G59','Origines pièce'],['G73 / G83','Perçage brise-copeaux / débourrage (Q)'],['G81 / G82','Perçage / avec temporisation P'],['G84 / G85','Taraudage / alésage'],['G80','Annule le cycle'],['G90 / G91','Cotes absolues / relatives'],['G98 / G99','Retour au plan initial / au plan R'],['T1 M06','Change l’outil']],
coupe: [['M03 / M05','Torche ou faisceau allumé / éteint'],['G04 P500','Temps de perçage de la tôle, en ms'],['G00 / G01','Rapide / coupe en ligne droite'],['G02 / G03','Arcs et cercles'],['G41 / G42','Compense la largeur de saignée, à gauche / à droite'],['G40','Annule la compensation']],
commun: [['M00 / M01','Arrêt programmé / optionnel'],['M03 M04 M05','Broche sens horaire, anti-horaire, arrêt'],['M08 / M09','Arrosage marche / arrêt'],['M98 P… L…','Appel de sous-programme'],['M99 / M30','Retour / fin de programme'],['#1=…','Variable Macro B'],['IF […] GOTO n','Saut conditionnel'],['WHILE […] DO1 … END1','Boucle'],['G65 P… A… B…','Appel de macro avec arguments']]
};
if (typeof module !== 'undefined') module.exports = { OUTILS, BRUTS, EXEMPLES, CODES };
