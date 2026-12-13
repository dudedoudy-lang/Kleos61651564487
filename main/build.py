# Builds ../app/kleos-test-local-en.html (the main page the Worker serves) from the numbered pieces in src/*.part,
# joined in file-name order, byte for byte. The pieces follow the numbered sections of the page (see the
# "=====" headers): edit a piece, then run  python3 main/build.py  and commit both the piece and the built page
# (Cloudflare deploys the committed app/ folder as is, its build command is empty).
#   python3 main/build.py           write the page
#   python3 main/build.py --check   only compare: exit 1 if the page is not exactly what the pieces give
import os,sys,glob
D=os.path.dirname(os.path.abspath(__file__))
OUT=os.path.join(D,'..','app','kleos-test-local-en.html')
parts=sorted(glob.glob(os.path.join(D,'src','*.part')))
assert parts,'no piece in main/src'
data=b''.join(open(p,'rb').read() for p in parts)
if '--check' in sys.argv:
    same=os.path.exists(OUT) and open(OUT,'rb').read()==data
    print('app/kleos-test-local-en.html',('matches' if same else 'DIFFERS from'),len(parts),'pieces')
    sys.exit(0 if same else 1)
open(OUT,'wb').write(data)
print('built app/kleos-test-local-en.html from',len(parts),'pieces,',len(data),'bytes')
