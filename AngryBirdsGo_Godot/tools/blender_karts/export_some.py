import bpy, sys
D=r"C:\Users\Joan\AppData\Local\Temp\claude\s\250502007251\scratchpad\soap"
exec(open(D+r"\kartlib.py",encoding="utf-8").read())
out=D+r"\out"; res={}
L=[("SSKM","kartsoap.py"),("MMKR","k_mmkr.py"),("DRLR","k_drlr.py"),("STYG","k_styg.py"),("PTNK","k_ptnk.py"),("BGBM","k_bgbm.py"),("IBLT","k_iblt.py"),("CRUN","k_crun.py"),("BBUG","k_bbug.py"),("CSTR","k_cstr.py"),("BBRN","k_bbrn.py"),("PBOX","k_pbox.py"),("RSNT","k_rsnt.py"),("PNXS","k_pnxs.py"),
("HGDR","k_hgdr.py"),("SCSR","k_scsr.py"),("WWND","k_wwnd.py"),("BRLR","k_brlr.py"),("TTMP","k_ttmp.py"),("KKYK","k_kkyk.py"),("AGTR","k_agtr.py"),
("BBQK","k_bbqk.py"),("CWGN","k_cwgn.py"),("MMBL","k_mmbl.py"),("PBKR","k_pbkr.py"),("HGRD","k_hgrd.py"),("RRCR","k_rrcr.py"),("TTSH","k_ttsh.py"),
("SSCP","k_sscp.py"),("TBAR","k_tbar.py"),("SOUT","k_sout.py"),("TTKR","k_ttkr.py"),("SHSL","k_shsl.py"),("BCNT","k_bcnt.py"),("ARLR","k_arlr.py")]
n=0
ONLY=set('BCNT CWGN HGDR SCSR BRLR'.split())
for code,f in L:
    if code not in ONLY: continue
    g={}; exec(open(D+"\\"+f,encoding="utf-8").read(), g)
    for lv in range(1,6):
        try: g["ALT_LEVEL"]=lv; g["build"](lv); g["_alt_finalize"](); export_kart(code,lv,out); n+=1
        except Exception as e: res[(code,lv)]=repr(e)[:200]
print("EXPORTED",n,res)
