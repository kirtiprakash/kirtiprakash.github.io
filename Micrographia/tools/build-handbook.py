"""Build the downloadable developed-chapters edition from the website registry.
Run from Micrographia/: python tools/build-handbook.py (node + reportlab required).
"""
import json, subprocess, pathlib, html
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Image, PageBreak, KeepTogether, Table, TableStyle
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from fontTools.ttLib import TTFont as InspectFont

root=pathlib.Path(__file__).resolve().parents[1]
raw=subprocess.check_output(["node","-e",r"""
const vm=require('vm'),fs=require('fs');const window={};
const context=vm.createContext({window,Math});
vm.runInContext(fs.readFileSync('assets/curriculum.js','utf8'),context);
window.MG.sim={escape:String};
vm.runInContext(fs.readFileSync('assets/handbook.js','utf8'),context);
process.stdout.write(JSON.stringify({chapters:window.MG.handbook.chapters,plates:window.MG.handbook.plates}));
"""],cwd=root,text=True)
data=json.loads(raw); chapters=data["chapters"];plates={x["id"]:x for x in data["plates"]}
# The shipped Lora faces and DejaVu Sans are used as actual font files, not screenshots.
fonts=root/"assets/fonts"
math_font=pathlib.Path("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf")
for n,f in [("Lora",fonts/"lora-regular.ttf"),("LoraBold",fonts/"lora-bold.ttf"),("Math",math_font)]:
 pdfmetrics.registerFont(TTFont(n,str(f)))
maps={n:InspectFont(str(f)).getBestCmap() for n,f in [("Lora",fonts/"lora-regular.ttf"),("LoraBold",fonts/"lora-bold.ttf")]}
forest=colors.HexColor("#25473D"); muted=colors.HexColor("#536259"); gold=colors.HexColor("#A38043"); paper=colors.HexColor("#F9F8F3")
def styled(name,font,size,leading,**kw): return ParagraphStyle(name,fontName=font,fontSize=size,leading=leading,textColor=forest,**kw)
styles={"title":styled("title","LoraBold",33,42,spaceAfter=14),"chap":styled("chapter","LoraBold",25,31,spaceAfter=10),"h":styled("section","LoraBold",15,20,spaceBefore=8,spaceAfter=5),"body":styled("body","Lora",10.8,16,spaceAfter=8),"lead":styled("lead","Lora",13,19,spaceAfter=14),"small":styled("small","Math",8.3,12,spaceAfter=5),"tag":styled("tag","Math",9,13,spaceAfter=7),"eq":styled("eq","Math",12,17,spaceAfter=7)}
def glyphs(s,font="Lora"):
 s=s.replace("–","-").replace("—"," - ").replace("‑","-")
 if font not in maps:return html.escape(s)
 return "".join(html.escape(c) if ord(c) in maps[font] or c.isspace() else '<font name="Math">'+html.escape(c)+'</font>' for c in s)
def P(text,style="body"):
 st=styles[style];return Paragraph(glyphs(text,st.fontName),st)
def link(label,url):return '<link href="'+html.escape(url,quote=True)+'" color="#25473D">'+html.escape(label)+'</link>'
def fig(p,maxheight=260):
 src=root/p["src"]
 i=Image(str(src)); scale=min(480/i.imageWidth,maxheight/i.imageHeight,1);i.drawWidth=i.imageWidth*scale;i.drawHeight=i.imageHeight*scale;i.hAlign="CENTER"
 cap=Paragraph(glyphs(p["title"]+" | "+p["context"],"Math")+"<br/>"+glyphs(p["authors"]+" ("+str(p["year"])+"), "+p["journal"]+", "+p["figure"]+". ","Math")+link("DOI: "+p["doi"],"https://doi.org/"+p["doi"])+" · "+link("CC BY 4.0","https://creativecommons.org/licenses/by/4.0/")+" · Figure reproduced without cropping.",styles["small"])
 return KeepTogether([i,Spacer(1,7),cap])
def equation(s):
 t=Table([[P(s,"eq")]],colWidths=[A4[0]-116]);t.setStyle(TableStyle([("BACKGROUND",(0,0),(-1,-1),colors.HexColor("#E9EEE5")),("BOX",(0,0),(-1,-1),.4,colors.HexColor("#D0DDCD")),("LEFTPADDING",(0,0),(-1,-1),12),("RIGHTPADDING",(0,0),(-1,-1),12),("TOPPADDING",(0,0),(-1,-1),10),("BOTTOMPADDING",(0,0),(-1,-1),5)]));return t
def concept(s):return [P(s[0],"h"),P(s[1]),equation(s[2]),Spacer(1,7),P(s[3])]
def header(canvas,doc):
 w,h=A4;canvas.saveState();canvas.setFillColor(paper);canvas.rect(0,0,w,h,fill=1,stroke=0)
 canvas.setFillColor(forest);canvas.setFont("Math",8);canvas.drawString(53,h-31,"MICROGRAPHIA   /   THE SCIENCE OF SEEING");canvas.setStrokeColor(gold);canvas.line(53,h-40,w-53,h-40)
 canvas.setFillColor(muted);canvas.drawString(53,28,"Developed chapters · Open illustrated handbook");canvas.drawRightString(w-53,28,str(doc.page));canvas.restoreState()
story=[Spacer(1,22),P("AN ILLUSTRATED HANDBOOK OF MODERN MICROSCOPY","tag"),P("Micrographia","title"),P("The science of seeing","chap"),P("From photons to molecules. From images to knowledge.","lead"),fig(plates["chromatin"],280),Spacer(1,12),P("Developed chapters edition","h"),P("Three original introductory chapters, accompanying publication figures, learning objectives, equations and practical exercises. The full online curriculum contains 76 interactive laboratories."),P("Kirti Prakash · with research from collaborators","small"),P("Contents","h")]
for id,c in chapters.items():story.append(Paragraph(link("Chapter "+id+" · "+c["title"],"https://kirtiprakash.github.io/Micrographia/?view=chapter&id="+id),styles["body"]))
for id,c in chapters.items():
 story.extend([PageBreak(),P("HANDBOOK · CHAPTER "+id,"tag"),P(c["title"],"chap"),P(c["lead"],"lead"),P("Learning objectives","h")])
 for o in c["objectives"]:story.append(P("• "+o))
 for sec in c["sections"][:2]:story.extend(concept(sec))
 story.extend([PageBreak(),P("CHAPTER "+id+" · CONTINUED","tag"),*concept(c["sections"][2]),P("Research in practice","h"),fig(plates[c["fig"]],235 if id=="43" else 270),P("Work through the experiment","h"),P(c["exercise"]),Paragraph(link("Open the interactive laboratory","https://kirtiprakash.github.io/Micrographia/?view=lab&id="+id),styles["small"]),P("Further reading","h")])
 for title,doi in c["reading"]:story.append(Paragraph(link(title+" · "+doi,"https://doi.org/"+doi),styles["small"]))
out=root/"book/micrographia-developed-chapters.pdf";out.parent.mkdir(exist_ok=True)
SimpleDocTemplate(str(out),pagesize=A4,leftMargin=58,rightMargin=58,topMargin=55,bottomMargin=49,title="Micrographia: Developed Chapters",author="Kirti Prakash",subject="Open illustrated handbook of modern microscopy").build(story,onFirstPage=header,onLaterPages=header)
print(out)
