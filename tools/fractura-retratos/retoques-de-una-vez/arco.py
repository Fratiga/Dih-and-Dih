import os, math, shutil
from PIL import Image
RAIZ = r"C:\Users\mherr\OneDrive\Desktop\dnd\dnd_compendio"
SP = os.path.dirname(os.path.abspath(__file__))
p = os.path.join(RAIZ, "assets", "fractura", "retratos", "caballeros-del-reino", "cazador.png")
copia = os.path.join(SP, "cazador_sin_arco.png")
if not os.path.exists(copia): shutil.copy(p, copia)
im = Image.open(copia).convert("RGBA"); px = im.load(); W, H = im.size
orig = im.copy(); po = orig.load()
CONTORNO = (20, 15, 20, 255)
MADERA, SOMBRA, LUZ, PUNTA = (107, 68, 38, 255), (70, 42, 22, 255), (143, 94, 51, 255), (205, 176, 112, 255)
CUERDA = (205, 185, 140, 255)
A, B = (52.0, 38.0), (3.0, 77.0)                 # puntas: arriba sobre su hombro izquierdo, abajo a la izquierda
M = ((A[0] + B[0]) / 2, (A[1] + B[1]) / 2)
L = math.hypot(B[0] - A[0], B[1] - A[1])
n = (-(B[1] - A[1]) / L, (B[0] - A[0]) / L)       # perpendicular
if n[0] > 0: n = (-n[0], -n[1])                   # hacia arriba a la izquierda, como en la referencia
C = (M[0] + n[0] * L * 0.95, M[1] + n[1] * L * 0.95)
detras = set()
def bez(t): return ((1 - t) ** 2 * A[0] + 2 * (1 - t) * t * C[0] + t * t * B[0], (1 - t) ** 2 * A[1] + 2 * (1 - t) * t * C[1] + t * t * B[1])
pinta = {}
for i in range(801):
    t = i / 800; x, y = bez(t)
    # grosor 2: la fila de dentro con luz, la de fuera en sombra; las puntas más claras
    col_in, col_out = (PUNTA, PUNTA) if t < 0.05 or t > 0.95 else (LUZ, SOMBRA)
    for k, col in ((0, MADERA if col_in != PUNTA else PUNTA), (1, col_out)):
        q = (int(round(x + n[0] * k)), int(round(y + n[1] * k)))
        if q not in pinta or col == MADERA: pinta[q] = col
    q = (int(round(x - n[0])), int(round(y - n[1])))
    if q not in pinta and not (t < 0.05 or t > 0.95): pinta[q] = col_in
# la madera va detrás: solo donde no hay cuerpo
for (x, y), c in pinta.items():
    if 0 <= x < W and 0 <= y < H and po[x, y][3] == 0: px[x, y] = c; detras.add((x, y))
# contorno de la madera
for (x, y) in list(detras):
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        qx, qy = x + dx, y + dy
        if 0 <= qx < W and 0 <= qy < H and px[qx, qy][3] == 0: px[qx, qy] = CONTORNO
# la cuerda, recta y por delante, cruzando el pecho
pasos = int(max(abs(B[0] - A[0]), abs(B[1] - A[1]))) * 2
for i in range(pasos + 1):
    t = i / pasos; x = int(round(A[0] + (B[0] - A[0]) * t)); y = int(round(A[1] + (B[1] - A[1]) * t))
    if 0 <= x < W and 0 <= y < H: px[x, y] = CUERDA
im.save(p)
im.resize((W * 6, H * 6), Image.Resampling.NEAREST).save(os.path.join(SP, "cazador_arco_x6.png"))
print("ok", C)
