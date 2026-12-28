/* brushprosp.js - prospettiva: porta un quadrilatero dell'immagine su un rettangolo diritto. Il calcolo lo fa la scheda grafica (WebGL). */
(function (w) {
    'use strict';
    var B = w.Brush, P = B.Prospettiva = {}, gl = null, tela = null, prog = null, tex = null, MAX = 4096;
    var VS = 'attribute vec2 p; varying vec2 u; void main(){ u = vec2(p.x,1.-p.y); gl_Position = vec4(p*2.-1.,0.,1.); }';
    var FS = 'precision highp float; varying vec2 u; uniform sampler2D img; uniform mat3 m; void main(){ vec3 q = m*vec3(u,1.); vec2 s = q.xy/q.z; gl_FragColor = s.x < -.0005 || s.y < -.0005 || s.x > 1.0005 || s.y > 1.0005 ? vec4(0.) : texture2D(img,s); }';
    function prepara() {
        if (gl && !gl.isContextLost()) return true;
        try {
            tela = B.canvas(16, 16); gl = tela.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, preserveDrawingBuffer: true }); if (!gl) return false; MAX = gl.getParameter(gl.MAX_TEXTURE_SIZE);
            prog = gl.createProgram(); [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); gl.attachShader(prog, s); });
            gl.bindAttribLocation(prog, 0, 'p'); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog)); gl.useProgram(prog);
            gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
            tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (x) { gl.texParameteri(gl.TEXTURE_2D, x[0], x[1]); });
            gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); return true;
        } catch (e) { console.error(e); gl = null; return false; }
    }
    P.funziona = prepara;
    /* matrice che porta il quadrato (0,0)-(1,1) sui quattro punti: alto a sinistra, alto a destra, basso a destra, basso a sinistra */
    P.matrice = function (q) {
        var a = q[0], b = q[1], c = q[2], e = q[3], sx = a.x - b.x + c.x - e.x, sy = a.y - b.y + c.y - e.y, x1 = b.x - c.x, x2 = e.x - c.x, y1 = b.y - c.y, y2 = e.y - c.y, d = x1 * y2 - x2 * y1, g = (sx * y2 - x2 * sy) / d, h = (x1 * sy - sx * y1) / d;
        return [b.x - a.x + g * b.x, e.x - a.x + h * e.x, a.x, b.y - a.y + g * b.y, e.y - a.y + h * e.y, a.y, g, h, 1];
    };
    /* s = immagine, q = quattro punti in frazioni di s (0-1), W H = misure del risultato -> canvas */
    P.raddrizza = function (s, q, W, H) {
        if (!prepara()) throw new Error('WebGL assente'); var k = Math.min(1, MAX / Math.max(s.width, s.height)), o = Math.min(1, MAX / Math.max(W, H)), x, c;
        if (k < 1) { c = B.canvas(Math.floor(s.width * k), Math.floor(s.height * k)); x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, c.width, c.height); s = c; }
        W = Math.max(1, Math.round(W * o)); H = Math.max(1, Math.round(H * o)); tela.width = W; tela.height = H; if (gl.drawingBufferWidth !== W || gl.drawingBufferHeight !== H) throw new Error('immagine troppo grande');
        gl.viewport(0, 0, W, H); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s); var m = P.matrice(q); gl.uniformMatrix3fv(gl.getUniformLocation(prog, 'm'), false, [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); c = B.canvas(W, H); c.getContext('2d').drawImage(tela, 0, 0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); tela.width = tela.height = 1; return c;
    };
    /* q = quattro punti in pixel. true se formano un quadrilatero senza lati incrociati ne' rientranze */
    P.valido = function (q) { var n = 0; for (var i = 0; i < 4; i++) { var a = q[i], b = q[(i + 1) % 4], c = q[(i + 2) % 4]; if ((b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x) > 1) n++; } return n === 4; };
})(window);
