import sys, numpy as np
from PIL import Image
import os; D = os.path.dirname(os.path.abspath(__file__)) + '/'
for k in sys.argv[1:]:
    d = np.asarray(Image.open(D + k + '.png').convert('L')).astype(float)
    r = np.asarray(Image.open(D + 'overlays/' + k + '.png').convert('RGB')).astype(float)
    line = d < 120   # (the drawing's ink)
    o = r * 0.85 + 30; o[line] = [230, 20, 20]
    Image.fromarray(o.clip(0, 255).astype(np.uint8)).save(D + f'overlays/{k}_over.png')
    im = Image.fromarray(o.clip(0, 255).astype(np.uint8)); im.resize((im.width * 6 // 10, im.height * 6 // 10)).save(D + f'overlays/{k}_over_small.png')
