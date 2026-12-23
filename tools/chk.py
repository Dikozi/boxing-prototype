# Вынимает игровой скрипт из index.html (последний точный «<script>»: хвост с
# данными помечен id и не мешает) и гоняет через node --check.
import collections, io, os, re, subprocess, sys, tempfile
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s = io.open(os.path.join(root, 'index.html'), encoding='utf-8').read()
i = s.rindex('<script>'); j = s.index('</script>', i)
out = os.path.join(tempfile.gettempdir(), 'klinch-game.js')
io.open(out, 'w', encoding='utf-8').write(s[i + 8:j])
print('game.js:', s[i + 8:j].count('\n'), 'строк ->', out)
# Две функции верхнего уровня с одним именем — синтаксически верный код, где
# вторая молча затирает первую. Так wrapA модели (градусы) затёрла wrapA
# шарниров (радианы), и на каждом тяжёлом ударе локоть побитого распрямлялся
# рывком на 28 единиц.
dup = [k for k, n in collections.Counter(re.findall(r'^function (\w+)', s[i + 8:j], re.M)).items() if n > 1]
if dup: print('✖ повторно объявлены функции:', ', '.join(dup))
sys.exit(subprocess.call(['node', '--check', out]) or bool(dup))
