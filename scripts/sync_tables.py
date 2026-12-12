"""bld_simulator の resources から手順表を data/ に取り込む。
使い方: python3 scripts/sync_tables.py <bld_simulator のフォルダ>
取り込んだコミットを data/SOURCE.md に記録する。手順表を直すときは bld_simulator 側を直してからこれを流す。"""
import pathlib, shutil, subprocess, sys
FILES = ['ufr_expanded.json', 'uf_expanded.json', 'ufr.csv', 'uf.csv']
src = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '../bld_simulator').resolve()
data = pathlib.Path(__file__).resolve().parent.parent / 'data'
for f in FILES:
    shutil.copyfile(src / 'resources' / f, data / f)
try:
    rev = subprocess.run(['git', '-C', str(src), 'rev-parse', 'HEAD'], capture_output=True, text=True, check=True).stdout.strip()
    dirty = subprocess.run(['git', '-C', str(src), 'status', '--porcelain', 'resources'], capture_output=True, text=True).stdout.strip()
except Exception:
    rev, dirty = '（不明）', ''
(data / 'SOURCE.md').write_text(
    '# 手順表の出どころ\n\n'
    f'- リポジトリ: https://github.com/greenteasocha/bld_simulator\n- コミット: {rev}{"（resources に未コミットの変更あり）" if dirty else ""}\n'
    f'- ファイル: {", ".join("resources/" + f for f in FILES)}\n', encoding='utf-8')
print('synced', rev)
