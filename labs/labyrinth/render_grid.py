"""Create a lossless background for the route validator from the challenge grid."""
import json
from pathlib import Path
from PIL import Image, ImageDraw

grid = json.loads(Path('maze_challenge.json').read_text())['grid']
image = Image.new('RGB', (1320, 1465), '#101c29')
draw = ImageDraw.Draw(image)
for y, row in enumerate(grid):
    for x, cell in enumerate(row):
        if cell == '1':
            left, top = 48 + 24*x, 105 + 24*y
            draw.rectangle((left, top, left+23, top+23), fill='#dce9ec')
image.save('grid.png')
