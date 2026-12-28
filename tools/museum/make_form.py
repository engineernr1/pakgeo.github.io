"""Makes the Excel form for the museum samples.

    python tools/museum/make_form.py new-form.xlsx                 (blank, with one example row)
    python tools/museum/make_form.py new.xlsx --placeholders       (the twelve placeholder samples)

Never overwrites a file, so a filled form cannot be lost. Needs openpyxl.
"""
import os, sys
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation as DV
from openpyxl.utils import get_column_letter as L
if len(sys.argv) < 2: sys.exit(__doc__)
OUT = sys.argv[1]
if os.path.exists(OUT): sys.exit(f'{OUT} already exists. Choose another name.')
COL=[('Sample no.',11,'n'),('Show on website?',12,'n'),('Name (English)',26,'n'),('Name (Urdu)',24,'u'),('Type',11,'n'),('Area',24,'n'),('Geological age',16,'n'),('Description (English)',52,'n'),('Description (Urdu)',52,'u'),
('When collected',16,'o'),('Size',16,'o'),('Rock formation',24,'o'),('Million years',13,'o'),('His story (English)',44,'o'),('His story (Urdu)',44,'ou'),('Star piece?',11,'o'),('Related paper',22,'o'),('Exact place (private)',30,'p'),('Private notes',28,'p')]
AR=[('Salt Range','کوہستان نمک',32.65,72.6),('Surghar Range','کوہ سرغر',32.92,71.3),('Marwat Range','کوہ مروت',32.3,70.81),('Potwar Plateau','سطح مرتفع پوٹھوہار',33.15,72.75),('Kohat Plateau','سطح مرتفع کوہاٹ',33.3,71.4),('Kashmir','کشمیر',34.4,73.9),('Gilgit-Baltistan','گلگت بلتستان',35.7,74.7),('Swat and Buner','سوات اور بونیر',34.55,72.45),('Hazara','ہزارہ',34.2,73.2),('Chitral','چترال',35.9,71.9),('Sulaiman Range','کوہ سلیمان',30.6,69.9),('Pishin and Muslim Bagh','پشین اور مسلم باغ',30.82,67.75),('Zhob','ژوب',31.35,69.5),('Ziarat','زیارت',30.38,67.73),('Chagai','چاغی',29.0,64.0),('Makran Coast','ساحل مکران',25.4,63.6),('Kirthar Range','کوہ کیرتھر',26.3,67.3),('Lower Sindh','زیریں سندھ',25.3,68.0),('Tharparkar','تھرپارکر',24.6,70.4)]
AG=[('Precambrian','پری کیمبرین',4600,539),('Cambrian','کیمبرین',539,487),('Ordovician','آرڈووشین',487,443),('Silurian','سلورین',443,420),('Devonian','ڈیوونین',420,359),('Carboniferous','کاربونی فیرس',359,299),('Permian','پرمین',299,252),('Triassic','ٹرائی ایسک',252,201),('Jurassic','جوراسک',201,143),('Cretaceous','کریٹیشیئس',143,66),('Paleogene','پیلیوجین',66,23),('Neogene','نیوجین',23,2.6),('Quaternary','کواٹرنری',2.6,0)]
P='Placeholder sample. '; U='عارضی نمونہ۔ '
ph=[('Salt crystal','نمک کی قلم','Mineral','Salt Range','Precambrian','Pink rock salt, left behind when an ancient shallow sea dried up.','گلابی چٹانی نمک، جو ایک قدیم کم گہرے سمندر کے خشک ہونے پر باقی رہ گیا۔','Salt Range Formation',545,'Yes',''),
('Trilobite','ٹرائیلوبائٹ','Fossil','Salt Range','Cambrian','An early sea animal with a jointed shell, distantly related to crabs and insects.','جوڑ دار خول والا ایک ابتدائی سمندری جانور، جو کیکڑوں اور کیڑوں کا دور کا رشتہ دار ہے۔','',515,'Yes',''),
('Nepheline syenite','نیفلین سائنائیٹ','Rock','Swat and Buner','Carboniferous','A pale igneous rock without quartz, used in making glass and ceramics.','کوارٹز سے خالی ہلکے رنگ کی آتشی چٹان، جو شیشہ اور سفالی اشیا بنانے میں کام آتی ہے۔','',300,'Yes','koga-chemicals-2012'),
('Brachiopod shell','بریکیوپوڈ کا خول','Fossil','Salt Range','Permian','A two-part seashell from the warm Permian sea that once covered this area.','پرمین دور کے گرم سمندر کا دو حصوں والا خول؛ یہ سمندر کبھی اس علاقے پر پھیلا ہوا تھا۔','Wargal Limestone',260,'No',''),
('Ammonoid','ایمونائڈ','Fossil','Salt Range','Triassic','A coiled shell whose owner swam in the sea soon after the greatest extinction in Earth history.','ایک بل کھایا ہوا خول، جس کا جاندار زمین کی سب سے بڑی معدومیت کے کچھ ہی بعد سمندر میں تیرتا تھا۔','Mianwali Formation',249,'Yes',''),
('Oolitic limestone','اولائٹی چونے کا پتھر','Rock','Surghar Range','Jurassic','Limestone made of tiny round grains that rolled about in warm, shallow water.','ننھے گول دانوں سے بنا چونے کا پتھر، جو گرم اور کم گہرے پانی میں لڑھکتے رہے۔','Samana Suk Formation',168,'No','chichali-2007'),
('Dinosaur footprint','ڈائنوسار کے پاؤں کا نشان','Fossil','Salt Range','Jurassic','A three-toed footprint pressed into soft mud that later hardened into rock.','نرم کیچڑ میں بنا تین انگلیوں والا نشان، جو بعد میں سخت ہو کر چٹان بن گیا۔','Samana Suk Formation',166,'Yes','dinosaur-tracks-2015'),
('Chromite','کرومائیٹ','Mineral','Pishin and Muslim Bagh','Cretaceous','A heavy black ore of chromium from a slice of ancient ocean floor.','کرومیم کی بھاری سیاہ کچ دھات، جو قدیم سمندری فرش کے ایک ٹکڑے سے ملتی ہے۔','',80,'Yes',''),
('Nummulite limestone','نمولائٹ والا چونے کا پتھر','Fossil','Salt Range','Paleogene','Limestone packed with coin-shaped shells, each built by a single-celled sea creature.','سکے جیسے خولوں سے بھرا چونے کا پتھر؛ ہر خول ایک خلیے والے سمندری جاندار نے بنایا۔','Sakesar Limestone',52,'No','sakesar-2010'),
('Ruby in marble','سنگ مرمر میں یاقوت','Mineral','Kashmir','Neogene','Red corundum crystals that grew in marble while the Himalaya was rising.','سرخ کورنڈم کی قلمیں، جو ہمالیہ کے بلند ہونے کے دوران سنگ مرمر میں بنیں۔','',16,'Yes',''),
('Fossil tooth','دانت کا فوسل','Fossil','Potwar Plateau','Neogene','A ridged grinding tooth of a large plant-eating mammal, from old river deposits.','ایک بڑے سبزہ خور ممالیہ کا ابھری دھاریوں والا دانت، جو قدیم دریائی ذخائر سے ملا۔','',10,'No',''),
('Petrified wood','پتھرائی ہوئی لکڑی','Fossil','Lower Sindh','Neogene','Wood in which minerals replaced the plant tissue, keeping its grain.','ایسی لکڑی جس میں معدنیات نے پودے کے ریشوں کی جگہ لے لی مگر ساخت باقی رہی۔','',8,'Yes','')]
num=[1,2,7,3,4,5,6,8,9,11,10,12]
F='Arial'; thin=Side(style='thin',color='D9D2C3'); box=Border(left=thin,right=thin,top=thin,bottom=thin)
fills={'n':'F6D9A8','u':'F6D9A8','o':'E4E9EC','ou':'E4E9EC','p':'E6DDE6'}
def make(path,data):
    wb=Workbook(); h=wb.active; h.title='How to fill'; ws=wb.create_sheet('Samples'); a=wb.create_sheet('Areas'); g=wb.create_sheet('Ages')
    for i,(n,w,k) in enumerate(COL,1):
        c=ws.cell(1,i,n); c.font=Font(name=F,bold=True,size=11); c.fill=PatternFill('solid',fgColor=fills[k]); c.alignment=Alignment(wrap_text=True,vertical='center',horizontal='center'); c.border=box; ws.column_dimensions[L(i)].width=w
        for r in range(2,152):
            c=ws.cell(r,i); c.font=Font(name=F,size=13 if 'u' in k else 11,italic=r==2 and data is None,color='808080' if r==2 and data is None else '000000'); c.border=box; c.alignment=Alignment(wrap_text=True,vertical='top',horizontal='right' if 'u' in k else 'left',readingOrder=2 if 'u' in k else 1)
            if k!='o' or n!='Million years': c.number_format='@'
            if n=='Million years': c.number_format='General'
    ws.row_dimensions[1].height=34; ws.freeze_panes='D2'
    ex=['S000','No','Ammonite (EXAMPLE, leave as it is)','ایمونائٹ (مثال)','Fossil','Salt Range','Jurassic','A coiled seashell. The ribs on the outside are well preserved.','سمندری جانور کا بل کھایا ہوا خول۔','March 1994','12 cm wide','Samana Suk Formation',165,'Found on a field trip with students after heavy rain.','','Yes','','Near the village, 200 m north of the road','On loan until June']
    rows=[ex] if data is None else data
    for r,row in enumerate(rows,2):
        for i,v in enumerate(row,1): ws.cell(r,i,v or None)
    if data is None:
        for r in range(3,152): ws.cell(r,1,f'S{r-2:03d}')
    for col,f in (('B','"Yes,No"'),('E','"Rock,Mineral,Fossil"'),('F','Areas!$A$2:$A$60'),('G','Ages!$A$2:$A$14'),('P','"Yes,No"')):
        d=DV(type='list',formula1=f,allow_blank=True,showErrorMessage=True,errorTitle='Please pick from the list',error='Choose one of the entries in the list. New areas can be added on the Areas sheet.'); ws.add_data_validation(d); d.add(f'{col}2:{col}151')
    for sh,hd,dat in ((a,('Area','Area (Urdu)','Latitude','Longitude'),AR),(g,('Age','Age (Urdu)','From million years','To million years'),AG)):
        for i,v in enumerate(hd,1):
            c=sh.cell(1,i,v); c.font=Font(name=F,bold=True); c.fill=PatternFill('solid',fgColor='E4E9EC'); sh.column_dimensions[L(i)].width=26
        for r,row in enumerate(dat,2):
            for i,v in enumerate(row,1): c=sh.cell(r,i,v); c.font=Font(name=F); 
        sh.freeze_panes='A2'
    a['F1']='To add an area: use the next empty row. Latitude and longitude only need to be approximate.'; g['F1']='Approximate dates, rounded from the International Chronostratigraphic Chart. Please do not change the order.'
    for sh in(a,g): sh['F1'].font=Font(name=F,italic=True,color='6B6558')
    T=[('#','Museum samples: how to fill this file'),
    ('','1. One row per sample, on the "Samples" sheet. Row S000 is an example.'),
    ('','2. Write the sample number (S001, S002 ...) on a small card or sticker kept with the sample.'),
    ('','3. Orange columns are needed. Fill English or Urdu, whichever is easier; the other can be drafted for you to check.'),
    ('','4. Grey columns are optional. Leave a box empty if you are not sure.'),
    ('','5. Purple columns are private and never appear on the website.'),
    ('','6. Type, Area and Geological age are picked from a list. A new area can be added on the "Areas" sheet.'),
    ('','7. "Million years" is optional. If empty, the middle of the chosen age is used.'),
    ('','8. "Star piece?": choose Yes for the best few. They are shown first in their area.'),
    ('','9. "Show on website?" must be Yes before a sample appears.'),
    ('#','Taking the photos'),
    ('','Background: put a pale stone on plain dark cloth, and a dark stone on plain white paper. The background is removed later, so the stone must stand out from it.'),
    ('','Light: from one side, so that ribs, grains and prints show up. Use a window without direct sun, or a ring light standing beside the sample. No flash.'),
    ('','Ring light: do not put the phone in the middle of the ring. That makes the surface look flat and leaves bright circles on shiny stones.'),
    ('','If the far side is too dark, stand a sheet of white paper there to reflect some light back.'),
    ('','Framing: show the whole sample, with a little empty space all round. Tap the sample on the phone screen to focus on it.'),
    ('','Extra photos: other sides, a close-up of the best detail, and one with a ruler or coin.'),
    ('#','Naming the photos'),
    ('','Main photo: S001-1.jpg'),
    ('','Second and third photos: S001-2.jpg, S001-3.jpg'),
    ('','Photo with a ruler or coin: S001-scale.jpg'),
    ('','Send the original files, by USB cable or Google Drive. WhatsApp makes photos smaller unless they are sent as a "Document".')]
    h.column_dimensions['A'].width=112; h.sheet_view.showGridLines=False
    for r,(k,e) in enumerate(T,1):
        c=h.cell(r,1,e); c.font=Font(name=F,bold=k=='#',size=15 if k=='#' else 11); c.alignment=Alignment(wrap_text=True,vertical='center')
        h.row_dimensions[r].height=40 if k=='#' else 34
    if data is None: wb.active=0
    wb.save(path)
if '--placeholders' not in sys.argv: make(OUT,None); sys.exit()
rows=[]
for n,(e,u,t,ar,ag,de,du,fo,ma,to,pa) in zip(num,ph): rows.append([f'S{n:03d}','Yes',e,u,t,ar,ag,P+de,U+du,'','',fo,ma,'','',to,pa,'','PLACEHOLDER'])
make(OUT,sorted(rows))
