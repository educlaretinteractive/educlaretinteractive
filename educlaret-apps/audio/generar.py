import asyncio, json, os, re, subprocess, edge_tts

FF = "ffmpeg"
VOCES = {"en-US": "en-US-EmmaNeural", "en-GB": "en-GB-SoniaNeural"}
SALIDA = "C:/Users/Joan/v2/public/audio"
TMP = "tmp"
frases = json.load(open("frases.json", encoding="utf-8"))
sem = asyncio.Semaphore(8)


def ff(*a):
    subprocess.run([FF, "-y", "-loglevel", "error", *a], check=True)


async def sintetizar(texto, voz, rate, destino):
    if os.path.exists(destino):
        return
    async with sem:
        for intento in range(4):
            try:
                await edge_tts.Communicate(texto, voz, rate=rate).save(destino + ".raw")
                break
            except Exception:
                if intento == 3:
                    raise
                await asyncio.sleep(2 * (intento + 1))
    ff("-i", destino + ".raw", "-ac", "1", "-ar", "24000", "-c:a", "libmp3lame", "-b:a", "32k", destino)
    os.remove(destino + ".raw")


def palabras(t):
    return [w for w in (re.sub(r"^[^\w']+|[^\w']+$", "", p) for p in t.split()) if w]


def ruta(p):
    return os.path.abspath(p).replace("\\", "/")


async def main():
    os.makedirs(TMP, exist_ok=True)
    ff("-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono", "-t", "0.45", "-c:a", "libmp3lame", "-b:a", "32k", TMP + "/silencio.mp3")
    for acento, voz in VOCES.items():
        os.makedirs(f"{SALIDA}/{acento}", exist_ok=True)
        os.makedirs(f"{TMP}/{acento}", exist_ok=True)
        tareas, vistas = [], {}
        for f in frases:
            tareas.append(sintetizar(f["t"], voz, "+0%", f"{SALIDA}/{acento}/{f['h']}.mp3"))
            for w in palabras(f["t"]):
                k = w.lower()
                if k not in vistas:
                    vistas[k] = f"{TMP}/{acento}/w{len(vistas)}.mp3"
                    tareas.append(sintetizar(w, voz, "-30%", vistas[k]))
        await asyncio.gather(*tareas)
        for f in frases:
            ws = palabras(f["t"])
            if not ws:
                continue
            lista = f"{TMP}/{acento}/{f['h']}.txt"
            with open(lista, "w") as fh:
                for i, w in enumerate(ws):
                    fh.write(f"file '{ruta(vistas[w.lower()])}'\n")
                    if i < len(ws) - 1:
                        fh.write(f"file '{ruta(TMP + '/silencio.mp3')}'\n")
            ff("-f", "concat", "-safe", "0", "-i", lista, "-c:a", "libmp3lame", "-b:a", "32k", "-ar", "24000", "-ac", "1", f"{SALIDA}/{acento}/{f['h']}-lento.mp3")
        print(acento, "listo", len(vistas), "palabras", flush=True)


asyncio.run(main())
