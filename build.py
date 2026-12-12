"""src/ と data/ から公開用のページを作る。
  dist/index.html  … トップ（コーナーとエッジを選ぶ）
  dist/corner.html … コーナー（バッファ UFR）
  dist/edge.html   … エッジ（バッファ UF）
どちらも 1 ファイルで完結する（three.js だけ CDN から読む）。"""
import json, pathlib
here = pathlib.Path(__file__).resolve().parent
read = lambda p: (here / p).read_text(encoding='utf-8')
tables = {
    'ufr_expanded': json.loads(read('data/ufr_expanded.json')),
    'uf_expanded': json.loads(read('data/uf_expanded.json')),
    'ufr_csv': read('data/ufr.csv'),
    'uf_csv': read('data/uf.csv'),
}
trainer = read('src/trainer.js').replace('/*TABLES*/', json.dumps(tables, ensure_ascii=False))
page = read('src/index.html').replace('/*CUBE*/', read('src/cube.js')).replace('/*TRAINER*/', trainer)
assert '</script' not in (read('src/cube.js') + trainer)
out = here / 'dist'; out.mkdir(exist_ok=True)
for kind, title in [('corner', 'コーナー練習'), ('edge', 'エッジ練習')]:
    (out / f'{kind}.html').write_text(page.replace('/*KIND*/', kind).replace('/*TITLE*/', title), encoding='utf-8')
    print(f'dist/{kind}.html')
(out / 'index.html').write_text(read('src/top.html'), encoding='utf-8')
print('dist/index.html')
