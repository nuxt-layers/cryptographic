"""Synthetic reference fixture writer, never production cryptographic code."""
import base64, hashlib, json, pathlib, subprocess, tempfile, sys
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.keywrap import aes_key_wrap
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from cryptography.hazmat.primitives import hashes
from asn1crypto.core import ObjectIdentifier

OUT = pathlib.Path(sys.argv[1])
OUT.mkdir(parents=True, exist_ok=True)
CTX = dict(installation='i', source='s', purpose='p', scope='platform', resource='r')
BIND = '2.25.143892597981495862445474874584502378963'
DATA = '1.2.840.113549.1.7.1'
GCM = '2.16.840.1.101.3.4.1.46'
KW = '2.16.840.1.101.3.4.1.45'
SHA512 = '2.16.840.1.101.3.4.2.3'
KEM = '2.16.840.1.101.3.4.4.2'
KDF = '1.2.840.113549.1.9.16.3.28'
MSG = b'abc'
CEK = bytes(range(32))
KEK = bytes(range(32,64))
NONCE = bytes(range(12))

def j(o): return json.dumps(o, sort_keys=True, separators=(',', ':'), ensure_ascii=False).encode()
def b64(b): return base64.urlsafe_b64encode(b).rstrip(b'=').decode()
def key(i,f): return dict(namespace='n', id=i, version='1', purpose='p', scope=CTX, family=f)
def bind(p,k,**kw): return dict(version=1, profile=p, context=CTX, kind=k, **kw)
def der(t,b):
    n=len(b); l=bytes([n]) if n<128 else bytes([128+(n.bit_length()+7)//8])+n.to_bytes((n.bit_length()+7)//8,'big')
    return bytes([t])+l+b

def seq(*x): return der(0x30,b''.join(x))
def st(*x): return der(0x31,b''.join(sorted(x)))
def oid(x): return ObjectIdentifier(x).dump()
def octs(x): return der(4,x)
def integer(x): return der(2,bytes([x]))
def alg(x,*p): return seq(oid(x),*p)
def attr(x,y): return seq(oid(x),st(y))
def tag(x,t): return bytes([t])+x[1:]
def ci(x,y): return seq(oid(x),der(0xa0,y))
def hkdf(secret,info): return HKDF(algorithm=hashes.SHA256(),length=32,salt=b'',info=info).derive(secret)
def ch(m,n):
    if n<24: return bytes([m*32+n])
    k=1 if n<256 else 2 if n<65536 else 4
    return bytes([m*32+{1:24,2:25,4:26}[k]])+n.to_bytes(k,'big')
def cb(x):
    if isinstance(x,int): return ch(0,x) if x>=0 else ch(1,-1-x)
    if isinstance(x,bytes): return ch(2,len(x))+x
    if isinstance(x,str): return ch(3,len(x.encode()))+x.encode()
    if isinstance(x,list): return ch(4,len(x))+b''.join(map(cb,x))
    if isinstance(x,dict): return ch(5,len(x))+b''.join(k+v for k,v in sorted((cb(k),cb(v)) for k,v in x.items()))
    raise TypeError(type(x))

def emit(name,**fields):
    for k,v in fields.items(): (OUT/(name+'.'+k+'.hex')).write_text(v.hex()+'\n')
    return {k:dict(bytes=len(v),sha256=hashlib.sha256(v).hexdigest()) for k,v in fields.items()}
def cms_env(profile,mode,recipients,keys,cek,nonce):
    ri=st(*recipients)
    meta=j(bind(profile,'envelope',mode=mode,keys=sorted(keys,key=lambda a:j(a['key'])),recipients=b64(ri)))
    aad=st(attr('1.2.840.113549.1.9.3',oid(DATA)),attr(BIND,octs(meta)))
    ct=AESGCM(cek).encrypt(nonce,MSG,aad)
    info=seq(oid(DATA),alg(GCM,seq(octs(nonce),integer(16))),der(0x80,ct[:-16]))
    wire=ci('1.2.840.113549.1.9.16.1.23',seq(integer(0),ri,info,tag(aad,0xa1),octs(ct[-16:])))
    return emit(profile,wire=wire,metadata=meta,aad=aad,recipient_set=ri,ciphertext=ct[:-16],tag=ct[-16:])
def cose(profile,kind,plaintext,k,nonce,case=None,**extra):
    meta=j(bind(profile,kind,**extra)); protected=cb({1:3,2:[-65537],5:nonce,-65537:meta})
    aad=cb(['Encrypt0',protected,b'']); ct=AESGCM(k).encrypt(nonce,plaintext,aad)
    wire=ch(6,16)+cb([protected,{},ct])
    return emit(case or profile,wire=wire,metadata=meta,protected=protected,aad=aad,ciphertext=ct[:-16],tag=ct[-16:])
def run(*args): subprocess.run(['openssl',*args],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
def make_key(tmp,name,algorithm,seed):
    priv=tmp/(name+'.pem'); pub=tmp/(name+'.pub.pem')
    run('genpkey','-algorithm',algorithm,'-pkeyopt','hexseed:'+seed.hex(),'-out',str(priv))
    run('pkey','-in',str(priv),'-pubout','-out',str(pub)); return priv,pub

def encap(tmp,name,pub,entropy):
    ct=tmp/(name+'.ct'); ss=tmp/(name+'.ss')
    run('pkeyutl','-encap','-pubin','-inkey',str(pub),'-pkeyopt','hexikme:'+entropy.hex(),'-out',str(ct),'-secret',str(ss))
    return ct.read_bytes(),ss.read_bytes()

def main():
    result={}
    result['sha256-v1']=emit('sha256-v1',wire=hashlib.sha256(MSG).hexdigest().encode())
    loc=key('k','wrapping'); wid=b'k'; wrapped=aes_key_wrap(KEK,CEK)
    ri=tag(seq(integer(4),seq(octs(wid)),alg(KW),octs(wrapped)),0xa2)
    result['cms-a256gcm-kek-v1']=cms_env('cms-a256gcm-kek-v1','symmetric',[ri],[dict(key=loc,wireIdentifier=b64(wid))],CEK,NONCE)
    result['cose-a256gcm-direct-v1']=cose('cose-a256gcm-direct-v1','envelope',MSG,bytes(range(64,96)),bytes(range(12,24)),mode='direct',key=key('d','data'))
    result['cose-a256gcm-wrap-v1']=cose('cose-a256gcm-wrap-v1','wrapped-key',CEK,bytes(range(128,160)),bytes(range(24,36)),key=key('w','wrapping'),dataPurpose='p')
    with tempfile.TemporaryDirectory() as d:
        tmp=pathlib.Path(d); ris=[]; keys=[]; recipient_cek=bytes(range(96,128))
        for i in (1,2):
            name='r'+str(i); kl=key(name,'recipient'); wid=name.encode()
            priv,pub=make_key(tmp,name,'ML-KEM-768',bytes([i])*64)
            ct,ss=encap(tmp,name,pub,bytes([i+2])*32)
            ukm=j(bind('cms-a256gcm-mlkem768-v1','envelope',key=kl))
            info=seq(alg(KW),integer(32),der(0xa0,octs(ukm)))
            derived=hkdf(ss,info); wrapped=aes_key_wrap(derived,recipient_cek)
            kemri=seq(integer(0),der(0x80,wid),alg(KEM),octs(ct),alg(KDF),integer(32),der(0xa0,octs(ukm)),alg(KW),octs(wrapped))
            ris.append(tag(seq(oid('1.2.840.113549.1.9.16.13.3'),kemri),0xa4)); keys.append(dict(key=kl,wireIdentifier=b64(wid)))
            result[name]=emit(name,ukm=ukm,kdf_info=info,kem_ciphertext=ct,shared_secret=ss,derived=derived,wrapped=wrapped,public_key=pub.read_bytes())
        result['cms-a256gcm-mlkem768-v1']=cms_env('cms-a256gcm-mlkem768-v1','recipient',ris,keys,recipient_cek,bytes(range(36,48)))
        name='r1'; kl=key(name,'recipient'); ct,ss=encap(tmp,'standalone',tmp/(name+'.pub.pem'),b'\x09'*32)
        meta=bind('mlkem768-kek-v1','encapsulation',key=kl,dataPurpose='p'); wire=j(dict(meta,ciphertext=b64(ct)))
        info=j(dict(meta,nextProfile='cose-a256gcm-wrap-v1')); derived=hkdf(ss,info)
        result['mlkem768-kek-v1']=emit('mlkem768-kek-v1',wire=wire,kdf_info=info,kem_ciphertext=ct,shared_secret=ss,derived=derived)
        result['derived-wrap']=cose('cose-a256gcm-wrap-v1','wrapped-key',CEK,derived,bytes(range(48,60)),case='derived-wrap',key=kl,recipient=kl,dataPurpose='p',encapsulationDigest=hashlib.sha256(wire).hexdigest())
        priv,pub=make_key(tmp,'sign','ML-DSA-65',b'\x08'*32)
        meta=j(bind('cms-mldsa65-v1','signature',key=key('s','signature'),representation='message'))
        digest=hashlib.sha512(MSG).digest(); attrs=st(attr('1.2.840.113549.1.9.3',oid(DATA)),attr('1.2.840.113549.1.9.4',octs(digest)),attr(BIND,octs(meta)))
        (tmp/'attrs').write_bytes(attrs); sig=tmp/'signature'
        run('pkeyutl','-sign','-rawin','-inkey',str(priv),'-in',str(tmp/'attrs'),'-pkeyopt','deterministic:1','-out',str(sig))
        si=seq(integer(3),der(0x80,b's'),alg(SHA512),tag(attrs,0xa0),alg('2.16.840.1.101.3.4.3.18'),octs(sig.read_bytes()))
        wire=ci('1.2.840.113549.1.7.2',seq(integer(3),st(alg(SHA512)),seq(oid(DATA)),st(si)))
        result['cms-mldsa65-v1']=emit('cms-mldsa65-v1',wire=wire,metadata=meta,signed_attributes=attrs,digest=digest,signature=sig.read_bytes(),public_key=pub.read_bytes())
    (OUT/'manifest.json').write_text(json.dumps(result,indent=2,sort_keys=True)+'\n')
    print(json.dumps({k:v['wire'] for k,v in result.items() if 'wire' in v},indent=2))
if __name__=='__main__': main()
