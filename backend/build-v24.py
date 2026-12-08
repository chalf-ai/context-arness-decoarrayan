from pathlib import Path
import re,sys,zipfile
root=Path(__file__).resolve().parent
src=Path(sys.argv[1])
html=(src/'v24.html').read_text()
media=src/'v24_files'
files={str(f.relative_to(root/'theme')):f.read_bytes() for f in (root/'theme').glob('*/*') if f.is_file()}
def extract(a,b):return html[html.index(a):html.index(b,html.index(a))]
header=extract('<header class="site-header"','<main id="main"')
hero=extract('<section class="hero-section','<div class="product-grid">')
terrace=extract('<section class="terrace-section','<section class="customer-stories')
css='\n'.join((media/name).read_text() for name in re.findall(r'href="./v24_files/([^"]+\.css)"',html))
def image(m):
 name=m[1]
 files['assets/'+name]=(media/name).read_bytes()
 return "{{ '"+name+"' | asset_url }}"
def rewrite(s):
 s=re.sub(r'\./v24_files/([\w.-]+\.(?:png|webp))',image,s)
 s=re.sub(r'https://[^/"]+\.chatgpt\.site/#/([^"]*)',lambda m: "{{ routes.root_url }}#"+(m[1].split('=')[-1] if '=' in m[1] else m[1]),s)
 s=s.replace('#1"','#ofertas"').replace('name="query"','name="q"').replace('<form ','<form action="{{ routes.search_url }}" ')
 s=re.sub(r'<span class="search-hints".*?</span>\s*</span>','',s,flags=re.S)
 return s
layout=files['layout/theme.liquid'].decode()
layout=layout[:layout.index('<body>')]+'''<body class="{% if request.page_type == 'index' %}is-home{% endif %}">'''+rewrite(header)+'''<main id="main" class="{% unless request.page_type == 'index' %}container{% endunless %}">{{ content_for_layout }}</main><script src="{{ 'v24.js' | asset_url }}" defer></script></body></html>'''
files['layout/theme.liquid']=layout.encode()
section=files['sections/sofas.liquid'].decode()
section=rewrite(hero)+'<div class="product-grid" id="sofas">'+section[section.index('{% assign modelos'):].replace('</section>','</div><p id="empty" hidden>Sin resultados para esta selección.</p></section>'+rewrite(terrace))
guide='''<section class="container" id="telas"><h2>Telas y colores</h2>{% for modelo in modelos %}{% assign p = all_products[modelo] %}{% if p != blank %}<details><summary>{{ p.title | escape }}</summary>{% for option in p.options_with_values %}{{ option.name | escape }} · {{ option.values | join: ', ' | escape }}<br>{% endfor %}<a href="{{ p.url }}">Ver modelo</a></details>{% endif %}{% endfor %}</section><section id="guia" class="container"><h2>Guía de medidas</h2><p>Mide el ancho disponible, el fondo y el paso por puertas y escaleras. Para un sofá cama, verifica también el espacio con la cama abierta.</p></section>'''
section=section.replace('{% schema %}',guide+'{% schema %}')
files['sections/sofas.liquid']=section.encode()
files['assets/base.css']=(css+'\n[hidden]{display:none!important}.card-photo img{width:100%;height:100%;object-fit:cover}.container img{max-width:100%}').encode()
files['assets/v24.js']=(root/'v24-ui.js').read_bytes()
files["snippets/card.liquid"]=(root/"v24-card.liquid").read_bytes()
for k,data in files.items():
 if k.endswith('.liquid'):
  for bad in [b'chatgpt.site',b'v24_files',b'chatgpt.com',b'example.com',b'preview-commerce']:
   assert bad not in data,(k,bad)
assert 'assets/portada.png' in files
with zipfile.ZipFile(sys.argv[2],'w',zipfile.ZIP_DEFLATED) as z:
 for k,v in files.items():z.writestr(k,v)
print(len(files),'files')
