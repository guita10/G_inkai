"""publica.py — tudo o que vai de "mudei uma coisa" ao zip pronto a arrastar.

COMO SE USA (da raiz do repositorio)
    python3 novo/tools/publica.py <pasta-de-saida>
        copia o conteudo, mede as imagens, faz o zip, descompacta-o e corre
        TODOS os testes nessa copia. No fim diz que ficheiros mudaram desde o
        que esta no ar. So diz "PRONTO" se tudo passou.
    python3 novo/tools/publica.py <pasta-de-saida> --etapa zip|testes|lenta
        so uma etapa: numa sessao com limite de tempo por comando, sao tres
        comandos curtos em vez de um comprido (zip primeiro)
    python3 novo/tools/publica.py --no-ar <zip> <id-do-deploy>
        depois de o Netlify confirmar: guarda em publicado.json o que ficou no
        ar, para a comparacao da vez seguinte

O QUE NAO FAZ: publicar. Quem arrasta o zip para o Netlify e o Frede.

PORQUE EXISTE (26 Dez 2026)
  Eram cinco comandos a mao, por ordem, e um esquecido nao dava erro: o site
  saia com textos antigos, ou testava-se a pasta e publicava-se outro zip.
  O numero de "changed" daqui tem de bater com o "N new files uploaded" do
  Netlify: e a prova de que foi este zip que ele recebeu.
"""
import hashlib, json, pathlib, shutil, subprocess, sys, time, zipfile
from concurrent.futures import ThreadPoolExecutor

TOOLS = pathlib.Path(__file__).resolve().parent
RAIZ = TOOLS.parent.parent
NO_AR = TOOLS / 'publicado.json'


def corre(*c):
    r = subprocess.run(c, cwd=RAIZ, capture_output=True, text=True)
    if r.returncode:
        raise SystemExit(f'ERRO em {" ".join(map(str, c))}\n{(r.stdout + r.stderr)[-1500:]}')
    return r.stdout.strip()


def impressoes(zip_):
    with zipfile.ZipFile(zip_) as z:
        return {n: hashlib.sha1(z.read(n)).hexdigest() for n in sorted(z.namelist())}


def etapa_zip(saida):
    print(corre('node', 'novo/tools/copia-dados.cjs'))
    print(corre('python3', 'novo/tools/imagens.py'))
    zip_ = pathlib.Path(corre('python3', 'novo/tools/faz-zip.py', saida).splitlines()[0])
    copia = saida / 'copia-do-zip'
    if copia.exists():
        shutil.rmtree(copia)
    with zipfile.ZipFile(zip_) as z:
        z.extractall(copia)
    (saida / 'zip.json').write_text(json.dumps({'zip': str(zip_), 'sha1': hashlib.sha1(zip_.read_bytes()).hexdigest()}))
    (saida / 'passou.json').unlink(missing_ok=True)
    return zip_


def testes(saida, grupos):
    """cada grupo e um processo; correm ao mesmo tempo"""
    def um(g):
        t = time.time()
        r = subprocess.run(['node', 'novo/tools/verify.mjs', '--pasta', saida / 'copia-do-zip', *g], cwd=RAIZ, capture_output=True, text=True)
        mas = [l for l in r.stdout.splitlines() if '✗' in l]
        fim = (r.stdout.strip().splitlines() or [r.stderr[-300:]])[-1]
        print(f'  {" ".join(g):22} {fim}  ({time.time() - t:.0f}s)', *mas, sep='\n    ' if mas else '', flush=True)
        return r.returncode == 0
    with ThreadPoolExecutor(4) as ex:
        return all(list(ex.map(um, grupos)))


def marca(saida, etapa, bem):
    f = saida / 'passou.json'
    d = json.loads(f.read_text()) if f.exists() else {}
    d[etapa] = bem
    f.write_text(json.dumps(d))


def fecho(saida):
    info = json.loads((saida / 'zip.json').read_text())
    zip_ = pathlib.Path(info['zip'])
    if hashlib.sha1(zip_.read_bytes()).hexdigest() != info['sha1']:
        raise SystemExit('ERRO: o zip mudou depois de ser testado. Recomeca pela etapa zip.')
    f = saida / 'passou.json'
    p = json.loads(f.read_text()) if f.exists() else {}
    if NO_AR.exists():
        antes = json.loads(NO_AR.read_text())
        a, d = antes['ficheiros'], impressoes(zip_)
        mudou = [n for n in d if a.get(n) != d[n]]
        saiu = [n for n in a if n not in d]
        print(f'\nDesde o deploy {antes["deploy"]}: {len(mudou)} ficheiros novos ou mudados, {len(saiu)} retirados')
        print('  ' + ', '.join(mudou[:12]) + (' ...' if len(mudou) > 12 else ''))
    if p.get('testes') and p.get('lenta'):
        print(f'\nPRONTO para o Frede arrastar: {zip_}')
        return 0
    print('\nNAO PUBLICAR: ' + ', '.join(f'{e} {"falhou" if e in p else "por correr"}' for e in ('testes', 'lenta') if not p.get(e)))
    return 1


def main():
    a = sys.argv[1:]
    if a[:1] == ['--no-ar'] and len(a) == 3:
        NO_AR.write_text(json.dumps({'deploy': a[2], 'ficheiros': impressoes(a[1])}, indent=0) + '\n')
        print(f'guardado: {a[2]}')
        return 0
    if not a or a[0].startswith('-') or len(a) not in (1, 3) or (len(a) == 3 and (a[1] != '--etapa' or a[2] not in ('zip', 'testes', 'lenta'))):
        raise SystemExit(__doc__)
    saida = pathlib.Path(a[0]).resolve()
    if saida == RAIZ or RAIZ in saida.parents:
        raise SystemExit('ERRO: a pasta de saida tem de ficar fora do repositorio')
    saida.mkdir(parents=True, exist_ok=True)
    qual = a[2] if len(a) == 3 else None
    if qual in (None, 'zip'):
        etapa_zip(saida)
    if qual in (None, 'testes'):
        marca(saida, 'testes', testes(saida, [['--so', g] for g in ('4', '3', '7', '6', '8', '1,2,5')]))
    if qual in (None, 'lenta'):                 # sozinha: mede saltos ao carregar, e nada mais deve pesar na maquina
        marca(saida, 'lenta', testes(saida, [['--so', '9', '--pagina', str(i)] for i in range(4)]))
    return fecho(saida) if qual != 'zip' else 0


if __name__ == '__main__':
    sys.exit(main())
