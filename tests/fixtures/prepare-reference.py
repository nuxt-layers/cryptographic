"""Prepare isolated PUBLIC/SYNTHETIC fixtures. Never use operational keys."""
import json, pathlib, subprocess, sys, hashlib
from asn1crypto import core

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = pathlib.Path(sys.argv[1]).resolve()
OUT.mkdir(parents=True, exist_ok=True)
if any(OUT.iterdir()):
    raise SystemExit("Use an empty fixture directory")
subprocess.run([sys.executable, str(ROOT / 'docs/reference-vectors/generate.py'), str(OUT)], check=True)
subprocess.run([sys.executable, str(ROOT / 'docs/reference-vectors/read-fixtures.py'), str(OUT)], check=True)
expected = json.loads((ROOT / 'docs/reference-vectors/expected-wire.json').read_text())
for name, spec in expected.items():
    wire = bytes.fromhex((OUT / (name + '.wire.hex')).read_text())
    if len(wire) != spec['bytes'] or hashlib.sha256(wire).hexdigest() != spec['sha256']:
        raise ValueError('Reference commitment mismatch: ' + name)

def openssl(*args):
    return subprocess.check_output(['openssl', *map(str,args)], stderr=subprocess.PIPE)

for name, algorithm, seed in [('r1','ML-KEM-768',bytes([1])*64),('r2','ML-KEM-768',bytes([2])*64),('s','ML-DSA-65',bytes([8])*32)]:
    private = OUT / (name+'.private.pem')
    public = OUT / (name+'.public.pem')
    openssl('genpkey','-algorithm',algorithm,'-pkeyopt','hexseed:'+seed.hex(),'-out',private)
    public.write_bytes(openssl('pkey','-in',private,'-pubout'))
    source = 'sign' if name == 's' else name
    recorded = OUT / (('cms-mldsa65-v1' if name=='s' else source)+'.public_key.hex')
    if public.read_bytes() != bytes.fromhex(recorded.read_text()):
        raise ValueError('Public key mismatch: '+name)

class SPKI(core.Sequence):
    _fields = [('algorithm',core.Sequence),('key',core.OctetBitString)]
der = openssl('pkey','-pubin','-in',OUT/'s.public.pem','-outform','DER')
raw = SPKI.load(der,strict=True)['key'].native
if len(raw) != 1952:
    raise ValueError('Wrong ML-DSA-65 public-key size')
signature = bytes.fromhex((OUT/'cms-mldsa65-v1.wire.hex').read_text())
wrong = OUT/'wrong-sign.private.pem'
openssl('genpkey','-algorithm','ML-DSA-65','-pkeyopt','hexseed:'+(bytes([9])*32).hex(),'-out',wrong)
wrong_raw = SPKI.load(openssl('pkey','-in',wrong,'-pubout','-outform','DER'),strict=True)['key'].native
wrong.unlink()
(OUT/'browser-public.json').write_text(json.dumps({'wire':signature.hex(),'publicKey':raw.hex(),'wrongPublicKey':wrong_raw.hex()}))
print('Prepared independent synthetic fixtures; browser-public.json contains public data only.')

