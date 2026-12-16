"""Inspect synthetic fixtures using ASN.1 parser and independent primitive calls."""
import base64, hashlib, json, pathlib, subprocess, tempfile, sys
from asn1crypto import cms, core, algos
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.keywrap import aes_key_unwrap
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from cryptography.hazmat.primitives import hashes
P=pathlib.Path(sys.argv[1])

def read(n,f='wire'): return bytes.fromhex((P/(n+'.'+f+'.hex')).read_text())
def check(a,b):
    if a!=b: raise ValueError('Fixture mismatch')
def run(*args): subprocess.run(['openssl',*args],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
class KemRI(core.Sequence):
    _fields=[('version',core.Integer),('rid',cms.RecipientIdentifier),('kem',algos.AlgorithmIdentifier),('kemct',core.OctetString),('kdf',algos.AlgorithmIdentifier),('kekLength',core.Integer),('ukm',core.OctetString,{'explicit':0,'optional':True}),('wrap',algos.AlgorithmIdentifier),('encryptedKey',core.OctetString)]
class KemInfo(core.Sequence):
    _fields=[('wrap',algos.AlgorithmIdentifier),('kekLength',core.Integer),('ukm',core.OctetString,{'explicit':0,'optional':True})]

def decap(tmp,i,ct):
    priv=tmp/'key'; ciphertext=tmp/'ct'; ss=tmp/'ss'
    run('genpkey','-algorithm','ML-KEM-768','-pkeyopt','hexseed:'+(bytes([i])*64).hex(),'-out',str(priv))
    ciphertext.write_bytes(ct)
    run('pkeyutl','-decap','-inkey',str(priv),'-in',str(ciphertext),'-secret',str(ss))
    return ss.read_bytes()
def derive(ss,info): return HKDF(algorithm=hashes.SHA256(),length=32,salt=b'',info=info).derive(ss)

def parse_cb(data,offset=0):
    head=data[offset]; offset+=1; major=head>>5; n=head&31
    if n in (24,25,26,27):
        size=1<<(n-24); n=int.from_bytes(data[offset:offset+size],'big'); offset+=size
    elif n>=28: raise ValueError('Unsupported CBOR')
    if major in (0,1): return (n if major==0 else -1-n),offset
    if major in (2,3):
        b=data[offset:offset+n]; return (b if major==2 else b.decode()),offset+n
    if major==4:
        a=[]
        for _ in range(n): v,offset=parse_cb(data,offset); a.append(v)
        return a,offset
    if major==5:
        a={}
        for _ in range(n): k,offset=parse_cb(data,offset); v,offset=parse_cb(data,offset); a[k]=v
        return a,offset
    if major==6:
        v,offset=parse_cb(data,offset); return (n,v),offset
    raise ValueError('Unsupported CBOR')
def cose(n,key,expected):
    w=read(n); (tag,a),end=parse_cb(w); check(end,len(w)); check(tag,16)
    protected,unprotected,ciphertext=a; header,end=parse_cb(protected); check(end,len(protected)); check(unprotected,{})
    aad=read(n,'aad'); aa,end=parse_cb(aad); check(end,len(aad)); check(aa,['Encrypt0',protected,b''])
    check(AESGCM(key).decrypt(header[5],ciphertext,aad),expected)
    check(header[-65537],read(n,'metadata'))

with tempfile.TemporaryDirectory() as d:
    tmp=pathlib.Path(d)
    for n in ('cms-a256gcm-kek-v1','cms-a256gcm-mlkem768-v1'):
        obj=cms.ContentInfo.load(read(n),strict=True)['content']; enc=obj['auth_encrypted_content_info']; attrs=obj['auth_attrs'].untag().dump(); check(attrs,read(n,'aad'))
        params=enc['content_encryption_algorithm']['parameters'].native; nonce=params['0']; ct=enc['encrypted_content'].native+obj['mac'].native
        for ri in obj['recipient_infos']:
            if ri.name=='kekri': cek=aes_key_unwrap(bytes(range(32,64)),ri.chosen['encrypted_key'].native)
            else:
                k=KemRI.load(ri.chosen['ori_value'].dump(),strict=True); i=int(k['rid'].chosen.native.decode()[-1]); ss=decap(tmp,i,k['kemct'].native)
                info=KemInfo({'wrap':k['wrap'],'kekLength':k['kekLength'],'ukm':k['ukm'].native}).dump(); check(info,read('r'+str(i),'kdf_info')); cek=aes_key_unwrap(derive(ss,info),k['encryptedKey'].native)
            check(AESGCM(cek).decrypt(nonce,ct,attrs),b'abc')
        print(n,'decoded and authenticated')
    cose('cose-a256gcm-direct-v1',bytes(range(64,96)),b'abc'); cose('cose-a256gcm-wrap-v1',bytes(range(128,160)),bytes(range(32)))
    n='mlkem768-kek-v1'; wire=json.loads(read(n)); ct=base64.urlsafe_b64decode(wire['ciphertext']+'=='); ss=decap(tmp,1,ct); k=derive(ss,read(n,'kdf_info')); check(k,read(n,'derived')); cose('derived-wrap',k,bytes(range(32)))
    print('COSE direct, durable wrap, standalone ML-KEM and derived wrap authenticated')
    n='cms-mldsa65-v1'; obj=cms.ContentInfo.load(read(n),strict=True)['content']; si=obj['signer_infos'][0]; attrs=si['signed_attrs'].untag().dump(); check(attrs,read(n,'signed_attributes'))
    check(hashlib.sha512(b'abc').digest(),read(n,'digest'))
    (tmp/'pub').write_bytes(read(n,'public_key')); (tmp/'attrs').write_bytes(attrs); (tmp/'sig').write_bytes(si['signature'].native)
    run('pkeyutl','-verify','-rawin','-pubin','-inkey',str(tmp/'pub'),'-in',str(tmp/'attrs'),'-sigfile',str(tmp/'sig'))
    print(n,'decoded and signature verified')
    check(read('sha256-v1'),hashlib.sha256(b'abc').hexdigest().encode()); print('SHA-256 wire verified')
