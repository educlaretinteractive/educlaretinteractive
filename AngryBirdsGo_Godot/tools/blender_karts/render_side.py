import bpy
D=r"C:\Users\Joan\AppData\Local\Temp\claude\s\250502007251\scratchpad\soap"
codes="BCNT CWGN HGDR SCSR BRLR".split()
SHEET_LIST=[(c,"k_"+c.lower()+".py",(7.0,0.0,1.0),0.6) for c in codes]
exec(open(D+r"\sheet_side.py",encoding="utf-8").read())
print("RENDERED")
