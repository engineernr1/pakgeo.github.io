"""Prepares a computer for the museum work. Safe to run again.

    python tools/museum/setup.py                    (uses Documents/pakgeo-archive)
    python tools/museum/setup.py "D:/some folder"

Creates, outside this repository:
    museum/samples.xlsx, museum/photos/     the form to fill in and the original photos
    museum-prototype/                       the placeholder samples
    museum-tools/                           Python packages and the background-removal model
"""
import hashlib, shutil, subprocess, sys, urllib.request, venv
from pathlib import Path

HERE = Path(__file__).resolve().parent
HOME = Path(sys.argv[1]) if len(sys.argv) > 1 else Path.home() / 'Documents' / 'pakgeo-archive'
MODEL = 'https://github.com/danielgatis/rembg/releases/download/v0.0.0/isnet-general-use.onnx'
SHA256 = '60920e99c45464f2ba57bee2ad08c919a52bbf852739e96947fbb4358c0d964a'

(HOME / 'museum' / 'photos').mkdir(parents=True, exist_ok=True)
if not (HOME / 'museum' / 'samples.xlsx').exists():
    shutil.copy(HERE / 'samples-blank.xlsx', HOME / 'museum' / 'samples.xlsx')
if not (HOME / 'museum-prototype').exists():
    shutil.copytree(HERE / 'placeholders', HOME / 'museum-prototype')

tools = HOME / 'museum-tools'; tools.mkdir(exist_ok=True)
py = tools / 'env' / ('Scripts/python.exe' if sys.platform == 'win32' else 'bin/python')
if not py.exists():
    print('Setting up Python packages ...'); venv.create(tools / 'env', with_pip=True)
subprocess.run([py, '-m', 'pip', 'install', '-q', '--disable-pip-version-check', 'openpyxl', 'pillow', 'onnxruntime'], check=True)

model = tools / 'isnet-general-use.onnx'
good = lambda: model.exists() and hashlib.sha256(model.read_bytes()).hexdigest() == SHA256
if not good():
    print('Downloading the background-removal model (171 MB) ...'); urllib.request.urlretrieve(MODEL, model)
    if not good(): model.unlink(); sys.exit('The model did not download correctly. Please run this again.')

build = HERE.parent / 'build_museum.py'
print(f'''
Ready. The form and the photos folder are in:
  {HOME / 'museum'}

When samples and photos are in place, run:
  "{py}" "{build}" "{HOME / 'museum'}"
''')
