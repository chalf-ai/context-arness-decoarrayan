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
layout=layout.replace('</head>', '''<link rel="icon" type="image/png" href="{{ 'deco-arrayan-symbol.png' | asset_url }}"><link rel="apple-touch-icon" href="{{ 'deco-arrayan-symbol.png' | asset_url }}"></head>''')
layout=layout[:layout.index('<body>')]+'''<body class="{% if request.page_type == 'index' %}is-home{% endif %}">'''+rewrite(header)+'''<main id="main" class="{% unless request.page_type == 'index' %}container{% endunless %}">{{ content_for_layout }}</main><script src="{{ 'v24.js' | asset_url }}" defer></script></body></html>'''
files['layout/theme.liquid']=layout.encode()
section=files['sections/sofas.liquid'].decode()
section=rewrite(hero)+'<div class="product-grid" id="sofas">'+section[section.index('{% assign modelos'):].replace('</section>','</div><p id="empty" hidden>Sin resultados para esta selección.</p></section>'+rewrite(terrace))
guide='''<section class="container" id="telas"><h2>Telas y colores</h2>{% for modelo in modelos %}{% assign p = all_products[modelo] %}{% if p != blank %}<details><summary>{{ p.title | escape }}</summary>{% for option in p.options_with_values %}{{ option.name | escape }} · {{ option.values | join: ', ' | escape }}<br>{% endfor %}<a href="{{ p.url }}">Ver modelo</a></details>{% endif %}{% endfor %}</section><section id="guia" class="container"><h2>Guía de medidas</h2><p>Mide el ancho disponible, el fondo y el paso por puertas y escaleras. Para un sofá cama, verifica también el espacio con la cama abierta.</p></section>'''
guide=(root/'fabrics.liquid').read_text()+guide[guide.index('<section id="guia"'):]
section=section.replace('{% schema %}',guide+'{% schema %}')
files['sections/sofas.liquid']=section.encode()
files['assets/base.css']=(css+'\n[hidden]{display:none!important}.card-photo img{width:100%;height:100%;object-fit:cover}.container img{max-width:100%}').encode()
files['assets/v24.js']=(root/'v24-ui.js').read_bytes()
files["snippets/card.liquid"]=(root/"v24-card.liquid").read_bytes()
cards=re.findall(r'<article class="product-card" data-product="(.*?)">(.*?)</article>',html,re.S)
assert len(cards)==11
photo="""{% if item.featured_image %}{{ item.featured_image | image_url: width: 1200 | image_tag }}{% else %}{% case item.handle %}"""
fallback=''
for h,body in cards:
 pic=re.search(r'<div class="card-photo">\s*<a [^>]*>(.*?)</a>',body,re.S)[1]
 pic=re.sub(r'width: [\d.]+px; height: [\d.]+px;', 'aspect-ratio: 3/2;',pic)
 photo+="{% when '"+h+"' %}"+rewrite(pic)
 title=re.search('<h3.*?>(.*?)</h3>',body,re.S)[1]
 title=re.sub('<[^>]*>','',title)
 fallback+="{% when '"+h+"' %}<article class='product-card'><div class='card-photo'>"+rewrite(pic)+"</div><div class='card-body'><h3>"+title+"</h3><p>Vista previa · Producto en borrador</p></div></article>"
files['snippets/photo.liquid']=(photo+'{% endcase %}{% endif %}').encode()
files['snippets/preview.liquid']=('{% case modelo %}'+fallback+'{% endcase %}').encode()
section=section.replace('<p>Falta {{ modelo | escape }}</p>',"{% render 'preview', modelo: modelo %}")
showroom=re.search(r'<section class="showroom-section".*?</section>',html,re.S)[0]
showroom=re.sub(r'<iframe.*?</iframe>','<iframe title="Mapa de Las Verbenas 8584, Las Condes" loading="lazy" src="https://maps.google.com/maps?q=Las%20Verbenas%208584%2C%20Las%20Condes%2C%20Chile&amp;z=16&amp;output=embed"></iframe>',showroom,flags=re.S)
guide=(root/'fabrics.liquid').read_text()+guide[guide.index('<section id="guia"'):]
section=section.replace('{% schema %}',rewrite(showroom)+'{% schema %}')
files['sections/sofas.liquid']=section.encode()
footer=re.search(r'<footer .*?</footer>',html,re.S)[0].replace('Prototipo visual. Precios e imágenes de referencia.','')
footer=re.sub(r'<button[^>]*>Mi carrito</button>',"""<a href="{{ routes.cart_url }}">Mi carrito</a>""",footer)
files['layout/theme.liquid']=layout.replace('</body>',rewrite(footer).replace('#ofertas">Mis favoritos','#favoritos">Mis favoritos')+'</body>').encode()
files['templates/product.liquid']=(root/'v24-product.liquid').read_bytes()
files['assets/base.css']+=b"""
.v24-detail{display:grid;grid-template-columns:1.4fr 1fr;gap:5vw;padding:4vw 0}.v24-gallery{min-width:0}.v24-gallery .card-preview{display:block;position:relative;aspect-ratio:1.5}.v24-buy{display:grid;gap:20px;margin:24px 0}.v24-buy output{font-size:1.6rem}.v24-buy fieldset{border:0;padding:0}.v24-buy label{display:inline-flex;align-items:center;gap:7px;padding:10px;border:1px solid #ddd;border-radius:6px;margin:5px 4px 0 0}.v24-buy label:has(:checked){border-color:currentColor}.v24-buy input{font-size:16px}.card-photo .visual-media img{max-width:none}.v24-gallery img{max-width:100%}@media(max-width:760px){.v24-detail{grid-template-columns:1fr}}
"""

tones="{% assign tint = color | handleize %}{% assign pair = model | append: '-' | append: tint %}{% case pair %}"
labels="{% case model %}"
for h,body in cards:
 for hexcode,key in re.findall(r'style="--swatch:(#[0-9A-Fa-f]{6})" data-card-color="([a-z-]+)"',body):
  tones+="{% when '"+h+"-"+key+"' %}<span class='da-dot' aria-hidden='true' style='--tone:"+hexcode+"'></span>"
 meta=re.search(r'class="card-meta">([^<]+)',body)[1]
 labels+="{% when '"+h+"' %}<p>"+meta+"</p>"
files['snippets/tone.liquid']=(tones+'{% endcase %}').encode()
files['snippets/fabric.liquid']=(labels+'{% endcase %}').encode()
files['templates/cart.liquid']=(root/'v24-cart.liquid').read_bytes()
files['assets/base.css']+=(root/'rc2.css').read_bytes()
for k,data in files.items():
 if k.endswith('.liquid'):
  for bad in [b'chatgpt.site',b'v24_files',b'chatgpt.com',b'example.com',b'preview-commerce']:
   assert bad not in data,(k,bad)
assert 'assets/portada.png' in files
with zipfile.ZipFile(sys.argv[2],'w',zipfile.ZIP_DEFLATED) as z:
 for k,v in files.items():z.writestr(k,v)
print(len(files),'files')
