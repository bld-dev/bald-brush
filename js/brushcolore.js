/* brushcolore.js - regolazioni del colore, struttura, atmosfera, filtri e vignettatura, calcolati dalla scheda grafica (WebGL).

   Una regolazione e' un oggetto con i soli valori diversi da quelli di partenza, per esempio { lum: 20, fil: 'seppia' }; null = nessuna.
   Sta nel livello (livello.reg) o nel progetto (doc.reg, vale per tutta l'immagine finita). Le foto non si modificano mai:
   il risultato si ricalcola dai valori, quindi si puo' sempre tornare indietro.
   Le immagini grandi si lavorano a riquadri, per non riempire la memoria del telefono.

   Struttura e atmosfera hanno bisogno di sapere quanto e' chiara la zona attorno a ogni punto. Si calcola una volta su una copia
   piccola dell'immagine, con una sfocatura che si ferma ai bordi degli oggetti ("filtro guidato"): cosi' non nascono aloni. */
(function (w, d) {
    'use strict';
    var B = w.Brush, C = B.Colore = {};
    /* [sigla, nome, minimo, massimo, valore di partenza] */
    C.COLORI = [['lum', 'Luminosità', -100, 100, 0], ['con', 'Contrasto', -100, 100, 0], ['sat', 'Saturazione', -100, 100, 0], ['atm', 'Atmosfera', -100, 100, 0], ['viv', 'Vividezza', -100, 100, 0], ['esp', 'Esposizione', -100, 100, 0],
        ['luc', 'Alte luci', -100, 100, 0], ['omb', 'Ombre', -100, 100, 0], ['bia', 'Bianchi', -100, 100, 0], ['ner', 'Neri', -100, 100, 0], ['tem', 'Temperatura', -100, 100, 0], ['tin', 'Tinta', -100, 100, 0], ['ton', 'Tonalità', -180, 180, 0]];
    C.DETTAGLI = [['str', 'Struttura', -100, 100, 0], ['nit', 'Nitidezza', 0, 100, 0]];
    /* vignettatura. vq negativo = bordi scuri, positivo = bordi chiari; la zona centrale che non cambia ha mezza larghezza va, mezza altezza vb
       e centro vx vy, in millesimi dell'immagine; vt = da ellisse (0) a rettangolo (100); vr = rotazione in gradi */
    C.VIGNETTA = [['vq', 'Intensità', -100, 100, 0], ['vs', 'Sfumatura', 0, 100, 60], ['vt', 'Forma', 0, 100, 0], ['va', 'Larghezza', 40, 1000, 370], ['vb', 'Altezza', 40, 1000, 370], ['vr', 'Rotazione', -90, 90, 0], ['vx', '', 0, 1000, 500], ['vy', '', 0, 1000, 500]];
    var INTENSITA = ['fi', 'Intensità', 0, 100, 50], TUTTE, SEMPLICI = ['lum', 'con', 'sat', 'viv', 'esp', 'luc', 'omb', 'bia', 'ner', 'tem', 'tin', 'ton'];

    /* un colore alla volta: h = tonalita', s = saturazione, l = luminosita', seguite dal numero del colore. GRADI = dove sta ciascuno nel giro dei colori */
    C.TINTE = ['Rosso', 'Arancio', 'Giallo', 'Verde', 'Azzurro', 'Blu', 'Viola', 'Rosa']; var GRADI = [0, 30, 60, 120, 190, 230, 275, 320, 360];
    C.BANDE = []; C.TINTE.forEach(function (n, i) { ['h', 's', 'l'].forEach(function (k) { C.BANDE.push([k + i, n, -100, 100, 0]); }); });
    /* curve: cv = { m, r, g, b } (tutti i canali, rosso, verde, blu), ciascuna un elenco di punti [entrata, uscita] da 0 a 255 */
    C.CURVE = [['m', 'Tutto'], ['r', 'Rosso'], ['g', 'Verde'], ['b', 'Blu']];
    function pulisciCurve(v) {
        var o = {}; if (!v || typeof v !== 'object') return null;
        C.CURVE.forEach(function (c) {
            var l = v[c[0]], q = []; if (!Array.isArray(l)) return;
            l.slice(0, 10).forEach(function (p) { var x = Math.round(+(p && p[0])), y = Math.round(+(p && p[1])); if (Number.isFinite(x) && Number.isFinite(y)) q.push([Math.min(255, Math.max(0, x)), Math.min(255, Math.max(0, y))]); });
            q.sort(function (a, b) { return a[0] - b[0]; }); q = q.filter(function (p, i) { return !i || p[0] > q[i - 1][0]; });
            if (q.length > 1 && !(q.length === 2 && q[0][0] === 0 && q[0][1] === 0 && q[1][0] === 255 && q[1][1] === 255)) o[c[0]] = q;
        });
        return Object.keys(o).length ? o : null;
    }
    /* valori della curva da 0 a 255: passa per i punti senza salire o scendere piu' di loro */
    C.linea = function (l) {
        var n = l.length, o = new Uint8Array(256), d = [], m = [], i, x; for (i = 0; i < n - 1; i++) d.push((l[i + 1][1] - l[i][1]) / (l[i + 1][0] - l[i][0]));
        for (i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 3 * (l[i + 1][0] - l[i - 1][0]) / ((2 * l[i + 1][0] - l[i][0] - l[i - 1][0]) / d[i - 1] + (l[i + 1][0] + l[i][0] - 2 * l[i - 1][0]) / d[i]));
        for (x = 0, i = 0; x < 256; x++) {
            if (x <= l[0][0]) { o[x] = l[0][1]; continue; } if (x >= l[n - 1][0]) { o[x] = l[n - 1][1]; continue; } while (x > l[i + 1][0]) i++;
            var h = l[i + 1][0] - l[i][0], t = (x - l[i][0]) / h, a = t * t, b = a * t; o[x] = Math.min(255, Math.max(0, Math.round((2 * b - 3 * a + 1) * l[i][1] + (b - 2 * a + t) * h * m[i] + (3 * a - 2 * b) * l[i + 1][1] + (b - a) * h * m[i + 1])));
        }
        return o;
    };
    function tabella(v) { var u = [[0, 0], [255, 255]], m = C.linea(v.m || u), c = [C.linea(v.r || u), C.linea(v.g || u), C.linea(v.b || u)], o = new Uint8Array(1024); for (var i = 0; i < 256; i++) { for (var k = 0; k < 3; k++) o[i * 4 + k] = c[k][m[i]]; o[i * 4 + 3] = 255; } return o; }
    TUTTE = C.COLORI.concat(C.DETTAGLI, C.VIGNETTA, C.BANDE, [INTENSITA]);

    /* ---------------- filtri ----------------
       m = matrice dei colori, o = quanto aggiungere a rosso, verde e blu, con = contrasto, vig = bordi scuri, gra = grana,
       sfo = sfocatura, str = struttura. Intensita': 0 = foto di partenza, 50 = filtro intero, 100 = effetto doppio. Oltre 50 il filtro si
       applica una seconda volta; b = cosa applicare la seconda volta, per i filtri che ripetuti non cambierebbero o tornerebbero indietro */
    var LU = [.2126, .7152, .0722];
    function colori(sat, r, g, b) { var k = [r, g, b], m = []; for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) m.push(k[i] * (LU[j] * (1 - sat) + (i === j ? sat : 0))); return m; }
    C.FILTRI = [
        ['', 'Originale', null],
        ['bn', 'Bianco e nero', { m: colori(0, 1, 1, 1), b: { con: .5 } }],
        ['bnforte', 'Nero intenso', { m: [.38, .54, .08, .38, .54, .08, .38, .54, .08], con: .55, gra: .15, b: { con: .7 } }],
        ['seppia', 'Seppia', { m: [.36, .69, .17, .31, .61, .15, .24, .48, .12], o: [.02, .01, 0], b: { m: colori(1.7, .97, .97, .97), con: .3 } }],
        ['vintage', 'Vintage', { m: colori(.72, .98, .93, .8), o: [.07, .05, .07], vig: .4, gra: .25 }],
        ['freddo', 'Freddo', { m: colori(.95, .9, 1, 1.14) }],
        ['caldo', 'Caldo', { m: colori(1.05, 1.11, 1.01, .84) }],
        ['pellicola', 'Pellicola', { m: colori(1.08, 1.02, .99, .94), o: [-.01, .012, .035], con: .28, gra: .35 }],
        ['sbiadito', 'Sbiadito', { m: colori(.75, .78, .78, .78), o: [.15, .145, .15] }],
        ['dramma', 'Drammatico', { m: colori(.62, 1, 1, 1.02), con: .45, vig: .45, str: .6 }],
        ['pop', 'Pop', { m: colori(1.55, 1.02, 1.02, 1.02), con: .25 }],
        ['notte', 'Notte', { m: colori(.7, .5, .64, .9), con: .15, vig: .4 }],
        ['rosa', 'Rosa', { m: colori(.88, 1.03, .92, .98), o: [.05, .01, .04] }],
        ['negativo', 'Negativo', { m: [-1, 0, 0, 0, -1, 0, 0, 0, -1], o: [1, 1, 1], b: { m: colori(1.4, 1, 1, 1), con: .4 } }],
        ['sfocatura', 'Sfocatura', { sfo: 1 }],
        ['grana', 'Grana', { gra: 1 }]
    ];
    function filtro(r) { var f = r.fil && C.FILTRI.find(function (x) { return x[0] === r.fil; }); return f && f[2] || null; }

    C.valore = function (r, k) { var v = TUTTE.find(function (x) { return x[0] === k; }); return r && k in r ? r[k] : v ? v[4] : ''; };
    /* restituisce la regolazione con un valore cambiato; null se non resta niente */
    C.metti = function (r, k, n) { r = Object.assign({}, r); r[k] = n; return C.pulisci(r); };
    C.pulisci = function (r) {           /* tiene solo valori validi e diversi da quelli di partenza */
        var o = {}; if (!r || typeof r !== 'object') return null;
        TUTTE.forEach(function (v) { if (r[v[0]] == null) return; var n = Math.round(+r[v[0]]); if (Number.isFinite(n)) { n = Math.min(v[3], Math.max(v[2], n)); if (n !== v[4]) o[v[0]] = n; } });
        var cv = pulisciCurve(r.cv); if (cv) o.cv = cv; if (filtro(r)) o.fil = r.fil; else delete o.fi;
        return Object.keys(o).length ? o : null;
    };
    /* progetti salvati prima della 1.00.005: l'intensita' 100 di allora e' il 50 di adesso, il filtro "vignettatura" non c'e' piu' e
       l'ampiezza della vignettatura era una sola, da 0 a 100. Restituisce la regolazione coi valori nuovi, che da' la stessa immagine */
    C.daVecchi = function (r) {
        if (!r || typeof r !== 'object') return null; var o = Object.assign({}, r);
        if (r.fil) { o.fi = (r.fi == null ? 100 : r.fi) / 2; if (r.fil === 'vignettatura') { delete o.fil; if (!r.vq) { o.vq = -1.7 * o.fi; o.va = 50; o.vs = 75; } } }
        if (o.vq) { var e = 1 - (o.va == null ? 50 : o.va) * .0095; o.vs = ((.12 + (o.vs == null ? 60 : o.vs) * .009) / e - .2) / .018; o.va = o.vb = e * 707; } else { delete o.va; delete o.vs; }
        return C.pulisci(o);
    };
    C.serve = function (r) { return !!r && (!!r.fil || !!r.vq || !!r.str || !!r.nit || !!r.cv || C.COLORI.concat(C.BANDE).some(function (v) { return r[v[0]]; })); };
    /* true se il risultato dipende da dove finisce l'immagine: bordi sfumati */
    C.aiBordi = function (r) { var f = r && filtro(r); return !!r && (!!r.vq || !!(f && f.vig)); };

    /* ---------------- programmi della scheda grafica ---------------- */
    var VERTICI = 'attribute vec2 p; varying vec2 u; uniform float gira; void main(){ u = p; gl_Position = vec4(p.x*2.-1., (p.y*2.-1.)*gira, 0., 1.); }';
    var TESTA = 'precision highp float; varying vec2 u; uniform sampler2D img; const vec3 LU = vec3(.2126,.7152,.0722);\n';
    /* numeri tra 0 e 1 scritti in due canali da 8 bit, per avere piu' precisione */
    var NUMERI = 'vec2 su(float v){ float x = floor(clamp(v,0.,1.)*65535.+.5), h = floor(x/256.); return vec2(h,x-h*256.)/255.; } float giu(vec2 e){ return dot(floor(e*255.+.5),vec2(256.,1.))/65535.; }\n';
    var PRINCIPALE = TESTA + NUMERI + [
        'uniform vec4 zona, area; uniform vec2 intera, mis; uniform sampler2D ms, ma;',        /* zona = riquadro in lavorazione; area = cornice della vignettatura; intera = misure dell'immagine; mis = misure delle mappe */
        'uniform float lum,con,sat,viv,esp,luc,omb,bia,ner,tem,tin,ton,atm,str,nit,vq,vs,vt,vr,fi,fcon,fvig,fgra,punto,fine,fi2,fcon2; uniform vec2 vc,vm; uniform mat3 fm,fm2; uniform vec3 fo,fo2; uniform vec3 hs[9]; uniform float hc[9]; uniform float fhs,fcv; uniform sampler2D lut;',
        'vec3 col(vec2 q){ vec4 t = texture2D(img,q); return t.a < .002 ? vec3(-1.) : t.rgb/t.a; }',
        'float curva(float c, float k){ return c < .5 ? .5*pow(2.*c,k) : 1.-.5*pow(2.-2.*c,k); }',
        /* chiarezza della zona attorno: a*L+b, con a e b letti dalla mappa e sfumati tra i quattro punti vicini */
        'vec2 leggi(sampler2D m, vec2 q){ vec2 p = q*mis-.5, i = floor(p), f = p-i; vec4 a = texture2D(m,(i+.5)/mis), b = texture2D(m,(i+vec2(1.5,.5))/mis), c = texture2D(m,(i+vec2(.5,1.5))/mis), e = texture2D(m,(i+1.5)/mis);',
        '  return mix(mix(vec2(giu(a.xy),giu(a.zw)),vec2(giu(b.xy),giu(b.zw)),f.x), mix(vec2(giu(c.xy),giu(c.zw)),vec2(giu(e.xy),giu(e.zw)),f.x), f.y); }',
        'float caso(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }',
        /* quanto un punto e' fuori dalla zona centrale: c = centro e m = mezze misure (frazioni dell'immagine), g = rotazione, t = da ellisse a rettangolo */
        'float bordo(vec2 P, vec2 c, vec2 m, float g, float t, float s){ vec2 p = P-area.xy-c*area.zw; float a = cos(g), b = sin(g), n = 2.+t*t*14.; p = abs(vec2(p.x*a+p.y*b,p.y*a-p.x*b))/(m*area.zw); float M = max(max(p.x,p.y),.0001); p /= M; return smoothstep(1.,1.2+s*1.8,M*pow(pow(p.x,n)+pow(p.y,n),1./n)); }',
        'vec3 filtra(vec3 c, mat3 m, vec3 o, float k){ vec3 z = clamp(m*c+o,0.,1.); if (k > 0.) { k = 1.+k*1.6; z = vec3(curva(z.r,k),curva(z.g,k),curva(z.b,k)); } return z; }',
        'void main(){',
        '  vec4 t = texture2D(img,u); if (t.a < .002) { gl_FragColor = vec4(0.); return; }',
        '  vec3 c = clamp(t.rgb/t.a,0.,1.); vec2 P = zona.xy+u*zona.zw; float L = dot(c,LU);',
        '  if (str != 0.) { vec2 m = leggi(ms,P/intera); float x = L-(m.x*L+m.y); if (str > 0. && x < 0.) x *= mix(.4,1.,smoothstep(.03,.42,L)); c += x*str*(str > 0. ? 2.5 : .95); }',
        '  if (nit > 0.) { vec2 o = fine/zona.zw; float s = 0., n = 0.; for (int i = 0; i < 8; i++) { float a = float(i)*.7854; vec3 q = col(u+vec2(cos(a),sin(a))*o); if (q.x >= 0.) { s += dot(q,LU); n += 1.; } } if (n > 0.) c += clamp(L-s/n,-.18,.18)*nit*2.2; }',
        '  c = clamp(c,0.,1.);',
        /* atmosfera: avvicina le zone scure e quelle chiare senza appiattire i particolari, e ravviva i colori; in negativo fa il contrario */
        '  if (atm != 0.) { L = dot(c,LU); vec2 m = leggi(ma,P/intera); float b = clamp(m.x*L+m.y,0.,1.), n = b+atm*(b < .5 ? 1.5 : 1.1)*(.5-b)*b*(1.35-b)*1.25, x = (L-b)*(1.+atm*.45);',
        '    float L2 = clamp(n+x,0.,1.); c *= (L2+.004)/(L+.004); float g = dot(c,LU); c = clamp(mix(vec3(g),c,1.+atm*(atm > 0. ? .3 : .3)),0.,1.); }',
        '  if (esp != 0.) c = pow(pow(c,vec3(2.2))*exp2(esp*2.),vec3(1./2.2));',
        /* temperatura e tinta: cambiano il colore, non quanto e' chiaro */
        '  if (tem != 0. || tin != 0.) { float a = dot(c,LU); c *= vec3(1.+.28*tem+.1*tin, 1.-.16*tin, 1.-.34*tem+.1*tin); c *= a/max(dot(c,LU),.0001); }',
        '  c = clamp(c,0.,1.);',
        '  float ni = max(-ner,0.)*.25, no = max(ner,0.)*.25, bi = 1.-max(bia,0.)*.35, bo = 1.-max(-bia,0.)*.35;',
        '  c = no + clamp((c-ni)/(bi-ni),0.,1.)*(bo-no);',
        '  L = dot(c,LU); float q = 1.-L;',
        '  float L2 = clamp(L + omb*1.7*L*q*q*q + luc*1.7*q*L*L*L, 0., 1.);',
        '  c *= (L2+.0001)/(L+.0001);',
        '  c = pow(clamp(c,0.,1.),vec3(exp2(-lum*1.2)));',
        '  if (con > 0.) { float k = 1.+con*1.6; c = vec3(curva(c.r,k),curva(c.g,k),curva(c.b,k)); }',
        '  else c = (c-.5)*(1.+con*.85)+.5;',
        /* tonalita': giro dei colori attorno all'asse dei grigi */
        '  if (ton != 0.) { float a = cos(ton), b = sin(ton); vec3 k = vec3(.57735); c = c*a + cross(k,c)*b + k*dot(k,c)*(1.-a); c = clamp(c,0.,1.); }',
        /* un colore alla volta: ogni punto prende i valori dei due colori tra cui si trova, tanto piu' quanto piu' e' colorato */
        '  if (fhs > 0.) { float A = max(c.r,max(c.g,c.b)), Z = min(c.r,min(c.g,c.b)), D = A-Z, w = smoothstep(.02,.22,D/max(A,.001))*smoothstep(.01,.06,D); if (w > 0.) {',
        '    float h = A == c.r ? mod((c.g-c.b)/D,6.) : A == c.g ? (c.b-c.r)/D+2. : (c.r-c.g)/D+4.; h *= 60.; vec3 v = vec3(0.); for (int i = 0; i < 8; i++) if (h >= hc[i] && h < hc[i+1]) v = mix(hs[i],hs[i+1],(h-hc[i])/(hc[i+1]-hc[i])); v *= w;',
        '    if (v.x != 0.) { float a = v.x*.7, l = dot(c,LU); vec3 k = vec3(.57735); c = clamp(c*cos(a)+cross(k,c)*sin(a)+k*dot(k,c)*(1.-cos(a)),0.,1.); c = clamp(c*(l+.0001)/(dot(c,LU)+.0001),0.,1.); }',
        '    c = clamp(mix(vec3(dot(c,LU)),c,1.+v.y),0.,1.); c = v.z > 0. ? mix(c,vec3(1.),v.z*.5) : c*(1.+v.z*.65); } }',
        '  float g = dot(c,LU), M = max(c.r,max(c.g,c.b)), m = min(c.r,min(c.g,c.b));',
        '  float f = 1. + sat*(sat > 0. ? 1.1 : 1.) ; f *= 1. + viv*(viv > 0. ? 1.4*(1.-(M-m)) : .8);',
        '  c = clamp(mix(vec3(g),c,f),0.,1.);',
        '  if (fcv > 0.) c = vec3(texture2D(lut,vec2(c.r*.99609+.00195,.5)).r,texture2D(lut,vec2(c.g*.99609+.00195,.5)).g,texture2D(lut,vec2(c.b*.99609+.00195,.5)).b);',
        /* filtro */
        '  if (fi > 0.) { c = mix(c,filtra(c,fm,fo,fcon),min(fi,1.)); if (fi2 > 0.) c = mix(c,filtra(c,fm2,fo2,fcon2),fi2); if (fvig > 0.) c *= 1.-min(bordo(P,vec2(.5),vec2(.37),0.,0.,.75)*fvig*fi,1.); }',
        '  if (vq != 0.) { float v = bordo(P,vc,vm,vr,vt,vs); c = vq < 0. ? c*(1.+v*vq) : mix(c,vec3(1.),v*vq); }',
        '  if (fgra > 0.) { vec2 p = (P-area.xy)/punto, i = floor(p), e = p-i; e = e*e*(3.-2.*e); i += 200.; float n = mix(mix(caso(i),caso(i+vec2(1.,0.)),e.x),mix(caso(i+vec2(0.,1.)),caso(i+1.),e.x),e.y)-.5; float x = dot(c,LU); c = clamp(c+n*fgra*fi*.42*(1.-.55*abs(2.*x-1.)),0.,1.); }',
        '  gl_FragColor = vec4(c*t.a,t.a);',
        '}'].join('\n');
    /* sfocatura in una direzione; si usa due volte, in orizzontale e in verticale */
    var SFOCA = TESTA + 'uniform vec2 passo; void main(){ vec4 s = vec4(0.); float n = 0.; for (int i = -20; i <= 20; i++) { float x = float(i)/20.*3., g = exp(-.5*x*x); s += texture2D(img,u+passo*x)*g; n += g; } gl_FragColor = s/n; }';
    /* mappe: chiarezza e suo quadrato; sfocatura dei numeri a 16 bit; calcolo di a e b */
    var CHIARO = TESTA + NUMERI + 'void main(){ vec4 t = texture2D(img,u); float L = t.a < .02 ? .5 : clamp(dot(t.rgb/t.a,LU),0.,1.); gl_FragColor = vec4(su(L),su(L*L)); }';
    var MEDIA = TESTA + NUMERI + 'uniform vec2 passo; void main(){ vec2 s = vec2(0.); float n = 0.; for (int i = -10; i <= 10; i++) { float x = float(i)/10.*2.5, g = exp(-.5*x*x); vec4 e = texture2D(img,u+passo*float(i)); s += vec2(giu(e.xy),giu(e.zw))*g; n += g; } gl_FragColor = vec4(su(s.x/n),su(s.y/n)); }';
    var GUIDA = TESTA + NUMERI + 'uniform float eps; void main(){ vec4 e = texture2D(img,u); float m = giu(e.xy), v = max(giu(e.zw)-m*m,0.), a = v/(v+eps); gl_FragColor = vec4(su(a),su(m*(1.-a))); }';

    var gl = null, tela = null, P = null, tex = null, LATO = 2048, rotta = false, MAPPA = 640;
    function programma(f) {
        function pezzo(tipo, testo) { var s = gl.createShader(tipo); gl.shaderSource(s, testo); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); return s; }
        var p = gl.createProgram(); gl.attachShader(p, pezzo(gl.VERTEX_SHADER, VERTICI)); gl.attachShader(p, pezzo(gl.FRAGMENT_SHADER, f)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
        var u = {}; return { p: p, u: function (n) { return n in u ? u[n] : (u[n] = gl.getUniformLocation(p, n)); } };
    }
    function prepara() {
        if (gl && !gl.isContextLost()) return true; if (rotta) return false;
        try {
            tela = d.createElement('canvas'); tela.width = tela.height = 16;
            gl = tela.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false }); if (!gl) throw new Error('WebGL assente');
            LATO = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE));
            P = { principale: programma(PRINCIPALE), sfoca: programma(SFOCA), chiaro: programma(CHIARO), media: programma(MEDIA), guida: programma(GUIDA) };
            gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
            gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.disable(gl.DITHER);
            /* 0 = riquadro di partenza, 1-2 = sfocature, 3 = copia piccola, 4-5 = passaggi delle mappe, 6 = mappa della struttura, 7 = dell'atmosfera, 8 = curve */
            tex = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (n) {
                var t = gl.createTexture(), f = n > 3 && n < 8 ? gl.NEAREST : gl.LINEAR; gl.bindTexture(gl.TEXTURE_2D, t);
                [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (x) { gl.texParameteri(gl.TEXTURE_2D, x[0], x[1]); });
                return { t: t, f: gl.createFramebuffer(), w: 0, h: 0 };
            });
            return true;
        } catch (e) { console.error(e); gl = null; rotta = true; return false; }
    }
    C.funziona = prepara;

    function usa(p, da, a, W, H) {       /* disegna con il programma p dalla texture "da" alla texture "a"; a = -1: sul canvas */
        gl.useProgram(p.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[da].t); gl.uniform1i(p.u('img'), 0);
        if (a < 0) gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        else {
            var x = tex[a];
            if (x.w !== W || x.h !== H) { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, x.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); x.w = W; x.h = H; gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); }
            gl.bindFramebuffer(gl.FRAMEBUFFER, x.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x.t, 0);
        }
        gl.viewport(0, 0, W, H); gl.uniform1f(p.u('gira'), a < 0 ? -1 : 1);
    }
    function disegna() { gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    function carica(n, c) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[n].t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); tex[n].w = c.width; tex[n].h = c.height; }
    /* mappa della chiarezza attorno a ogni punto: raggio in pixel della copia piccola, eps = quanto forte deve essere un bordo per fermare la sfocatura */
    function mappa(dove, W, H, raggio, eps) {
        var s = Math.max(1, Math.round(raggio / 10));
        function media(da, a, b) { usa(P.media, da, a, W, H); gl.uniform2f(P.media.u('passo'), s / W, 0); disegna(); usa(P.media, a, b, W, H); gl.uniform2f(P.media.u('passo'), 0, s / H); disegna(); }
        usa(P.chiaro, 3, 4, W, H); disegna(); media(4, 5, 4);
        usa(P.guida, 4, 5, W, H); gl.uniform1f(P.guida.u('eps'), eps); disegna(); media(5, 4, dove);
    }
    var pezzo = null, piccola = null, UNO = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    /* applica la regolazione r all'immagine s e la mette in "dove" (canvas da riusare, o niente).
       lato = lato lungo dell'immagine vera in pixel di s; area = cornice { x, y, w, h } in pixel di s: predefinite tutta s */
    C.applica = function (s, r, dove, lato, area) {
        var W = s.width, H = s.height; if (!dove) dove = B.canvas(W, H); if (dove.width !== W || dove.height !== H) { dove.width = W; dove.height = H; }
        lato = lato || Math.max(W, H); area = area || { x: 0, y: 0, w: W, h: H };
        var x = dove.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H);
        if (!prepara()) { x.drawImage(s, 0, 0); return dove; }
        var f = filtro(r) || {}, fi = r.fil ? C.valore(r, 'fi') / 50 : 0, str = Math.max(-1, Math.min(1.5, (r.str || 0) / 100 + (f.str || 0) * fi)), sigma = (f.sfo || 0) * fi * lato * .009;
        if (!pezzo) { pezzo = B.canvas(1, 1); piccola = B.canvas(1, 1); }
        var k = Math.min(1, MAPPA / Math.max(W, H)), mw = Math.max(1, Math.round(W * k)), mh = Math.max(1, Math.round(H * k));
        if (str || r.atm) {
            piccola.width = mw; piccola.height = mh; var y = piccola.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(s, 0, 0, mw, mh); carica(3, piccola);
            if (str) mappa(6, mw, mh, lato * k * .016, .012); if (r.atm) mappa(7, mw, mh, lato * k * .09, .03);
        }
        var m = (sigma ? Math.min(256, Math.ceil(sigma * 3) + 2) : 0) + (r.nit ? 8 : 0);            /* bordo in piu' attorno a ogni riquadro, per la sfocatura */
        var intero = W <= LATO && H <= LATO, passo = intero ? LATO : LATO - 2 * m; if (intero) m = 0;
        for (var Y = 0; Y < H; Y += passo) for (var X = 0; X < W; X += passo) {
            var a = Math.max(0, X - m), b = Math.max(0, Y - m), pw = Math.min(W, X + passo + m) - a, ph = Math.min(H, Y + passo + m) - b, lw = Math.min(passo, W - X), lh = Math.min(passo, H - Y);
            pezzo.width = pw; pezzo.height = ph; pezzo.getContext('2d').drawImage(s, a, b, pw, ph, 0, 0, pw, ph); carica(0, pezzo);
            if (tela.width !== pw || tela.height !== ph) { tela.width = pw; tela.height = ph; }
            if (sigma) { usa(P.sfoca, 0, 1, pw, ph); gl.uniform2f(P.sfoca.u('passo'), sigma / pw, 0); disegna(); usa(P.sfoca, 1, 2, pw, ph); gl.uniform2f(P.sfoca.u('passo'), 0, sigma / ph); disegna(); }
            var p = P.principale; usa(p, sigma ? 2 : 0, -1, pw, ph);
            gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex[6].t); gl.uniform1i(p.u('ms'), 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tex[7].t); gl.uniform1i(p.u('ma'), 2); gl.activeTexture(gl.TEXTURE0);
            gl.uniform4f(p.u('zona'), a, b, pw, ph); gl.uniform4f(p.u('area'), area.x, area.y, area.w, area.h); gl.uniform2f(p.u('intera'), W, H); gl.uniform2f(p.u('mis'), mw, mh);
            SEMPLICI.forEach(function (n) { gl.uniform1f(p.u(n), (r[n] || 0) / (n === 'ton' ? 180 / Math.PI : 100)); });
            gl.uniform1f(p.u('atm'), (r.atm || 0) / 100); gl.uniform1f(p.u('str'), str); gl.uniform1f(p.u('nit'), (r.nit || 0) / 100); gl.uniform1f(p.u('fine'), Math.max(.8, lato / 2600));
            ['vq', 'vs', 'vt'].forEach(function (v) { gl.uniform1f(p.u(v), C.valore(r, v) / 100); }); gl.uniform1f(p.u('vr'), C.valore(r, 'vr') * Math.PI / 180);
            gl.uniform2f(p.u('vc'), C.valore(r, 'vx') / 1000, C.valore(r, 'vy') / 1000); gl.uniform2f(p.u('vm'), C.valore(r, 'va') / 1000, C.valore(r, 'vb') / 1000);
            gl.uniform1f(p.u('fi'), fi); gl.uniform1f(p.u('fcon'), f.con || 0); gl.uniform1f(p.u('fvig'), f.vig || 0); gl.uniform1f(p.u('fgra'), f.gra || 0); gl.uniform1f(p.u('punto'), Math.max(1, lato / 1300));
            [['', f], ['2', f.b || f]].forEach(function (z) { var q = z[1].m || UNO, o = z[1].o || [0, 0, 0]; gl.uniformMatrix3fv(p.u('fm' + z[0]), false, [q[0], q[3], q[6], q[1], q[4], q[7], q[2], q[5], q[8]]); gl.uniform3f(p.u('fo' + z[0]), o[0], o[1], o[2]); });
            gl.uniform1f(p.u('fi2'), Math.max(0, fi - 1)); gl.uniform1f(p.u('fcon2'), (f.b || f).con || 0);
            var bande = C.BANDE.some(function (v) { return r[v[0]]; }); gl.uniform1f(p.u('fhs'), bande ? 1 : 0); gl.uniform1f(p.u('fcv'), r.cv ? 1 : 0);
            if (bande) { var q = []; for (var n = 0; n < 9; n++) ['h', 's', 'l'].forEach(function (z) { q.push((r[z + n % 8] || 0) / 100); }); gl.uniform3fv(p.u('hs'), q); gl.uniform1fv(p.u('hc'), GRADI); }
            gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, tex[8].t); gl.uniform1i(p.u('lut'), 3); if (r.cv) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, tabella(r.cv));
            disegna(); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0);
            x.drawImage(tela, X - a, Y - b, lw, lh, X, Y, lw, lh);
        }
        return dove;
    };
})(window, document);
