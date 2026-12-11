import re, json
CH = 2048
def lz4_block(src, out_size):
    dst = bytearray(); i = 0; n = len(src)
    while i < n:
        tok = src[i]; i += 1
        lit = tok >> 4
        if lit == 15:
            while True:
                b = src[i]; i += 1; lit += b
                if b != 255: break
        dst += src[i:i+lit]; i += lit
        if i >= n: break
        off = src[i] | (src[i+1] << 8); i += 2
        ml = tok & 15
        if ml == 15:
            while True:
                b = src[i]; i += 1; ml += b
                if b != 255: break
        ml += 4
        st = len(dst) - off
        for k in range(ml): dst.append(dst[st + k])
    return bytes(dst[:out_size])
class Pkg:
    def __init__(self, path):
        s = open(path + '.js').read()
        self.meta = json.loads(re.search(r'loadPackage\((\{"files".*?\})\);', s, re.S).group(1))
        i = s.index('var compressedData = ') + 21; cd = s[i:s.index('\n;', i)]
        self.cd = json.loads(cd); self.raw = open(path + '.data', 'rb').read(); self.cache = {}
    def chunk(self, k):
        if k not in self.cache:
            o, sz, ok = self.cd['offsets'][k], self.cd['sizes'][k], self.cd['successes'][k]
            src = self.raw[o:o+sz]
            self.cache[k] = lz4_block(src, CH) if ok else src
        return self.cache[k]
    def read(self, start, end):
        out = bytearray(); p = start
        while p < end:
            k = p // CH; c = self.chunk(k); a = p - k * CH; b = min(CH, end - k * CH)
            out += c[a:b]; p = k * CH + b
        return bytes(out)
