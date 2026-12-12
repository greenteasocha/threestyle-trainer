"""ビルドから公開までを 1 回で行う。
  python scripts/deploy.py                 # 基盤の作成・更新 → ビルド → アップロード → キャッシュ削除
  python scripts/deploy.py --skip-infra    # 基盤はそのままで、ページだけ上げ直す

前提：AWS CLI v2 が使え、Route 53 に親ドメイン（既定では sochadev.click）のホストゾーンがあること。
初回は証明書の発行と CloudFront の作成で 10〜20 分ほどかかる。"""
import argparse, json, pathlib, shutil, subprocess, sys, time

ROOT = pathlib.Path(__file__).resolve().parent.parent
REGION = 'us-east-1'  # CloudFront 用の証明書がここにしか置けないため
# dist のファイル → S3 のキー。/corner・/edge で開けるよう拡張子なしで置く
PAGES = {'index.html': 'index.html', 'corner.html': 'corner', 'edge.html': 'edge'}


def aws(*args, profile=None, capture=True):
    cmd = [AWS, *args, '--region', REGION] + (['--profile', profile] if profile else [])
    r = subprocess.run(cmd, capture_output=capture, text=True)
    if r.returncode != 0:
        sys.exit(f'失敗: {" ".join(cmd)}\n{(r.stderr or "").strip()}')
    return r.stdout


def hosted_zone_id(domain, profile):
    """ドメインを含むホストゾーンのうち、いちばん長く一致するものの ID"""
    labels = domain.rstrip('.').split('.')
    for i in range(1, len(labels) - 1):
        name = '.'.join(labels[i:]) + '.'
        out = json.loads(aws('route53', 'list-hosted-zones-by-name', '--dns-name', name, '--max-items', '1', profile=profile))
        zones = [z for z in out.get('HostedZones', []) if z['Name'] == name and not z['Config'].get('PrivateZone')]
        if zones:
            return zones[0]['Id'].split('/')[-1], name
    sys.exit(f'{domain} を含む Route 53 のパブリックホストゾーンが見つかりません')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--domain', default='threestyletrainer.sochadev.click')
    ap.add_argument('--stack', default='threestyle-trainer')
    ap.add_argument('--profile', help='AWS CLI のプロファイル名')
    ap.add_argument('--skip-infra', action='store_true', help='CloudFormation を流さない')
    a = ap.parse_args()

    if not a.skip_infra:
        zone, zone_name = hosted_zone_id(a.domain, a.profile)
        print(f'[1/4] 基盤（スタック {a.stack}、ホストゾーン {zone_name} {zone}）… 初回は 10〜20 分かかります')
        aws('cloudformation', 'deploy', '--stack-name', a.stack, '--template-file', str(ROOT / 'infra' / 'template.yaml'),
            '--parameter-overrides', f'DomainName={a.domain}', f'HostedZoneId={zone}',
            '--no-fail-on-empty-changeset', profile=a.profile, capture=False)
    else:
        print('[1/4] 基盤はそのまま')

    out = json.loads(aws('cloudformation', 'describe-stacks', '--stack-name', a.stack, profile=a.profile))
    o = {x['OutputKey']: x['OutputValue'] for x in out['Stacks'][0].get('Outputs', [])}
    bucket, dist_id, url = o['BucketName'], o['DistributionId'], o['Url']

    print('[2/4] ビルド')
    subprocess.run([sys.executable, str(ROOT / 'build.py')], check=True)

    print(f'[3/4] アップロード（s3://{bucket}）')
    for src, key in PAGES.items():
        aws('s3', 'cp', str(ROOT / 'dist' / src), f's3://{bucket}/{key}',
            '--content-type', 'text/html; charset=utf-8', '--cache-control', 'public, max-age=300', profile=a.profile)
        print(f'  {src} → /{"" if key == "index.html" else key}')

    print('[4/4] CloudFront のキャッシュを削除')
    inv = json.loads(aws('cloudfront', 'create-invalidation', '--distribution-id', dist_id, '--paths', '/*', profile=a.profile))
    print(f'  {inv["Invalidation"]["Id"]}（数分で反映）')
    print(f'\n公開先: {url}')


AWS = shutil.which('aws')
if __name__ == '__main__':
    if not AWS:
        sys.exit('AWS CLI（aws コマンド）が見つかりません。https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html')
    t = time.time(); main(); print(f'（{time.time() - t:.0f} 秒）')
