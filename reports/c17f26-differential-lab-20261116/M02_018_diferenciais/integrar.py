#!/usr/bin/env python3
"""Integração isolada; nunca sobrescreve, nem registra catálogo automaticamente."""
import argparse, pathlib, hashlib, re
P=pathlib.Path(__file__).resolve().parent
NAME='mp-m02-diferenciais-v1.js'; DEP='mp-m02-engrenagens-v1.js'; SRC=P/'canal'/'pecas'/NAME
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def main():
 ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--motor',required=True,type=pathlib.Path);ap.add_argument('--biblioteca',type=pathlib.Path);ap.add_argument('--confirmar',action='store_true');ap.add_argument('--instalar-dependencia',action='store_true');a=ap.parse_args()
 target=a.motor.expanduser().resolve()/'canal'/'pecas';dest=target/NAME;dep=target/DEP;source=P/'dependencias'/DEP
 if not target.is_dir() or target.is_symlink():ap.error('Pasta canal/pecas não encontrada ou link simbólico')
 print('PRE-FLIGHT; nenhum registro automático. SHA candidato:',sha(SRC))
 for root in [target,a.biblioteca]:
  if root is None:continue
  for p in root.expanduser().rglob('*'):
   if not p.is_file() or p.suffix not in {'.js','.md','.json'} or any(x in p.parts for x in ('.git','node_modules')):continue
   try:
    if p.stat().st_size<=2_000_000 and re.search(r'diferencial|differential|MPM02DiferenciaisV1',p.name+'\n'+p.read_text(errors='replace'),re.I):print('Candidato:',p)
   except OSError:continue
 for to,src in [(dest,SRC),(dep,source)]:
  if to.is_symlink() or (to.exists() and (not to.is_file() or sha(to)!=sha(src))):ap.error('Conflito: '+str(to))
 if not dep.exists() and not a.instalar_dependencia:
  print('Dependência M02.004 ausente; instale antes ou use --instalar-dependencia.')
  if a.confirmar:ap.error('Dependência ausente')
 if not a.confirmar:print('DRY RUN: nada alterado.');return
 for to,src in [(dep,source),(dest,SRC)]:
  if to.exists():continue
  try:
   with to.open('xb') as f:f.write(src.read_bytes())
  except FileExistsError:ap.error('Conflito concorrente: '+str(to))
  print('Copiado:',to)
 print('Verifique ordem de carregamento (M02.004 antes da criação de M02.018).')
if __name__=='__main__':main()
