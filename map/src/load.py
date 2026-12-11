from PIL import Image
def gray(path):                       # the plates have a transparent paper: lay them on white
    im=Image.open(path).convert('RGBA'); bg=Image.new('RGBA',im.size,'white'); bg.alpha_composite(im); return bg.convert('L')
