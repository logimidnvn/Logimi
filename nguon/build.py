# Ghép nguồn thành index.html: python3 nguon/build.py
import json, pathlib
d = pathlib.Path(__file__).parent; g = d.parent
du_an = json.loads((g / 'du-an.json').read_text())['duAn']
js = '\n'.join((d / f'a{i}.js').read_text() for i in range(1, 8)).replace('__DU_AN__', du_an).replace('</script', '<\\/script')
out = (d / 'shell.html').read_text().replace('<!--STYLES2-->', '<style>\n' + (d / 'style2.css').read_text() + '</style>').replace('<!--SCRIPTS-->', '<script>\n' + js + '\n</script>')
(g / 'index.html').write_text(out); print('index.html', len(out))
