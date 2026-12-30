"""Run from art/ after adding a curated illustration to catalog.json."""
from pathlib import Path
import json
from html import escape

works=json.loads(Path('catalog.json').read_text())['works']
page=Path('index.html')
start,end='<!-- collection -->','</main>'
before,after=page.read_text().split(start)
output=[before+start]
series=[(0,'A hazel tree at four scales'),(4,'Paths of repair')]
for index,(offset,title) in enumerate(series):
    stop=series[index+1][0] if index+1<len(series) else len(works)
    output.append(f'<section><p class="tag">Series {index+1:02}</p><h2>{title}</h2><div class="grid">')
    for work in works[offset:stop]:
        key=work['id']
        assert Path(key+'.webp').is_file()
        report=work['report']
        output.append(f'''<article id="{key}">
<a class="print" data-view="{key}" href="{key}.webp"><img loading="lazy" width="1536" height="1024" src="{key}.webp" alt="{escape(work['alt'])}"></a>
<h3><a href="#{key}">{escape(work['title'])}</a></h3>
<p>{escape(work['description'])}</p>
<div class="actions"><a href="{report}">Report {report.split('/')[-2]} ↗</a><a download href="{key}.webp">Save WebP ↓</a></div>
</article>''')
    output.append('</div></section>')
output.append(end+after.split(end)[-1])
page.write_text('\n'.join(output))
