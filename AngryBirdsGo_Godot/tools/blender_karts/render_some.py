import bpy
D=r"C:\Users\Joan\AppData\Local\Temp\claude\s\250502007251\scratchpad\soap"
codes="CRUN BBUG CSTR PBOX RSNT HGDR SCSR WWND BRLR KKYK AGTR BBQK CWGN MMBL PBKR TTSH SSCP TBAR SOUT TTKR SHSL BCNT ARLR".split()
SHEET_LIST=[(c,("kartsoap.py" if c=="SSKM" else "k_"+c.lower()+".py"),(4.3,-5.3,3.2),0.75) for c in codes]
exec(open(D+r"\sheet.py",encoding="utf-8").read())
print("RENDERED")
