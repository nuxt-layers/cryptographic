"""Independent restricted reader for SYNTHETIC package-output checks.
Not a production parser, not a general CMS or COSE implementation."""
import base64, hashlib, json, pathlib, subprocess, sys, tempfile
from asn1crypto import cms, core, algos
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.keywrap import aes_key_unwrap
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from cryptography.hazmat.primitives import hashes

profile, fixture_dir = sys.argv[1], pathlib.Path(sys.argv[2])
payload = json.loads(sys.stdin.read())
wire = bytes.fromhex(payload['wire'])
message = bytes.fromhex(payload.get('message','616263'))
CTX = dict(installation='i',source='s',purpose='p',scope='platform',resource='r')
BIND = '2.25.143892597981495862445474874584502378963'
def check(condition, label):
    if not condition: raise ValueError(label)
def j(obj): return json.dumps(obj,sort_keys=True,separators=(',',':'),ensure_ascii=False).encode()
def b64(data): return base64.urlsafe_b64encode(data).rstrip(b'=').decode()
def unb64(s):
    b=base64.urlsafe_b64decode(s+'='*((-len(s))%4))
    check(b64(b)==s,'base64url');return b
def locator(id,family): return dict(namespace='n',id=id,version='1',purpose='p',scope=CTX,family=family)
def binding(p,k,**kw): return dict(version=1,profile=p,context=CTX,kind=k,**kw)
def metadata(raw, expected):
    check(raw==j(expected),'exact metadata')
def derive(ss,info): return HKDF(algorithm=hashes.SHA256(),length=32,salt=b'',info=info).derive(ss)
class KemRI(core.Sequence):
    _fields=[('version',core.Integer),('rid',cms.RecipientIdentifier),('kem',algos.AlgorithmIdentifier),('kemct',core.OctetString),('kdf',algos.AlgorithmIdentifier),('kekLength',core.Integer),('ukm',core.OctetString,{'explicit':0,'optional':True}),('wrap',algos.AlgorithmIdentifier),('encryptedKey',core.OctetString)]
class KemInfo(core.Sequence):
    _fields=[('wrap',algos.AlgorithmIdentifier),('kekLength',core.Integer),('ukm',core.OctetString,{'explicit':0,'optional':True})]
def run(*args): subprocess.run(['openssl',*map(str,args)],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
def decap(id,ct):
    with tempfile.TemporaryDirectory() as d:
        p=pathlib.Path(d);(p/'ct').write_bytes(ct)
        run('pkeyutl','-decap','-inkey',fixture_dir/(id+'.private.pem'),'-in',p/'ct','-secret',p/'ss')
        return (p/'ss').read_bytes()
def attr(attrs,id):
    matches=[a for a in attrs if a['type'].dotted==id]
    check(len(matches)==1 and len(matches[0]['values'])==1,'attribute cardinality '+id)
    return matches[0]['values'][0]
def parse_cb(data,offset=0):
    check(offset<len(data),'truncated CBOR')
    h=data[offset];offset+=1;m=h>>5;n=h&31
    if n in (24,25,26,27):
        size=1<<(n-24);check(offset+size<=len(data),'length')
        n=int.from_bytes(data[offset:offset+size],'big');offset+=size
        check(n>=(24 if size==1 else 1<<(8*(size//2))),'non-minimal CBOR')
    elif n>=28: raise ValueError('indefinite CBOR')
    if m in (0,1):return (n if m==0 else -1-n),offset
    if m in (2,3):
        check(offset+n<=len(data),'truncated bytes');b=data[offset:offset+n]
        return (b if m==2 else b.decode()),offset+n
    if m==4:
        a=[]
        for _ in range(n):v,offset=parse_cb(data,offset);a.append(v)
        return a,offset
    if m==5:
        a={};previous=None
        for _ in range(n):
            start=offset;k,offset=parse_cb(data,offset);encoded=data[start:offset]
            check(previous is None or previous<encoded,'map ordering');previous=encoded
            check(k not in a,'duplicate');v,offset=parse_cb(data,offset);a[k]=v
        return a,offset
    if m==6:
        v,offset=parse_cb(data,offset);return (n,v),offset
    raise ValueError('unsupported CBOR')
def cb_head(m,n):
    if n<24:return bytes([m*32+n])
    size=1 if n<256 else 2 if n<65536 else 4
    return bytes([m*32+{1:24,2:25,4:26}[size]])+n.to_bytes(size,'big')
def cose(data,key,expected):
    (tag,a),end=parse_cb(data);check(end==len(data) and tag==16 and len(a)==3,'COSE outer')
    protected,unprotected,ct=a;headers,end=parse_cb(protected)
    check(end==len(protected) and unprotected=={} and set(headers)=={1,2,5,-65537},'COSE headers')
    check(headers[1]==3 and headers[2]==[-65537] and len(headers[5])==12,'COSE algorithm')
    metadata(headers[-65537],expected)
    aad=b'\x83\x68Encrypt0'+cb_head(2,len(protected))+protected+b'\x40'
    return AESGCM(key).decrypt(headers[5],ct,aad)
def standalone(data):
    parsed=json.loads(data);ct=unb64(parsed.pop('ciphertext'))
    expected=binding('mlkem768-kek-v1','encapsulation',key=locator('r1','recipient'),dataPurpose='p')
    check(parsed==expected and len(ct)==1088,'standalone binding')
    check(data==j(dict(expected,ciphertext=b64(ct))),'standalone canonical')
    return derive(decap('r1',ct),j(dict(expected,nextProfile='cose-a256gcm-wrap-v1')))
def cms_envelope():
    ci=cms.ContentInfo.load(wire,strict=True)
    check(ci['content_type'].dotted=='1.2.840.113549.1.9.16.1.23','content type')
    obj=ci['content'];enc=obj['auth_encrypted_content_info'];attrs=obj['auth_attrs']
    check(obj['version'].native=='v0' and len(attrs)==2,'CMS version/attrs')
    check(attr(attrs,'1.2.840.113549.1.9.3').dotted=='1.2.840.113549.1.7.1','id-data')
    raw=attr(attrs,BIND)
    raw=core.OctetString.load(raw.dump()).native
    recipients=obj['recipient_infos']; aad=attrs.untag().dump()
    check(enc['content_encryption_algorithm']['algorithm'].dotted=='2.16.840.1.101.3.4.1.46','GCM')
    params=enc['content_encryption_algorithm']['parameters'].native;nonce=params['0'];check(len(nonce)==12 and params['1']==16 and len(obj['mac'].native)==16,'GCM parameters')
    ct=enc['encrypted_content'].native+obj['mac'].native
    keys=[];recovered=[]
    for ri in recipients:
        if profile=='cms-a256gcm-kek-v1':
            check(ri.name=='kekri','KEK recipient')
            k=ri.chosen;id=k['kekid']['key_identifier'].native.decode()
            check(id=='k' and k['version'].native=='v4' and k['key_encryption_algorithm']['algorithm'].dotted=='2.16.840.1.101.3.4.1.45','KEK identity')
            cek=aes_key_unwrap(bytes(range(32,64)),k['encrypted_key'].native);family='wrapping'
        else:
            check(ri.name=='ori' and ri.chosen['ori_type'].dotted=='1.2.840.113549.1.9.16.13.3','KEM recipient')
            k=KemRI.load(ri.chosen['ori_value'].dump(),strict=True);id=k['rid'].chosen.native.decode();family='recipient'
            check(id in ('r1','r2') and k['version'].native==0 and k['kekLength'].native==32,'KEM identity')
            check(k['kem']['algorithm'].dotted=='2.16.840.1.101.3.4.4.2' and k['kdf']['algorithm'].dotted=='1.2.840.113549.1.9.16.3.28' and k['wrap']['algorithm'].dotted=='2.16.840.1.101.3.4.1.45','KEM algorithms')
            ukm=k['ukm'].native;metadata(ukm,binding(profile,'envelope',key=locator(id,family)))
            info=KemInfo({'wrap':k['wrap'],'kekLength':k['kekLength'],'ukm':ukm}).dump()
            cek=aes_key_unwrap(derive(decap(id,k['kemct'].native),info),k['encryptedKey'].native)
        keys.append(dict(key=locator(id,family),wireIdentifier=b64(id.encode())))
        recovered.append(AESGCM(cek).decrypt(nonce,ct,aad))
    expected_ids=['k'] if profile=='cms-a256gcm-kek-v1' else ['r1','r2']
    check(sorted(k['key']['id'] for k in keys)==expected_ids,'complete recipient set')
    metadata(raw,binding(profile,'envelope',mode='symmetric' if len(keys)==1 and expected_ids==['k'] else 'recipient',keys=sorted(keys,key=lambda k:j(k['key'])),recipients=b64(recipients.dump())))
    check(all(x==message for x in recovered),'all recovery paths')
    return message
def signature():
    ci=cms.ContentInfo.load(wire,strict=True);obj=ci['content'];check(ci['content_type'].dotted=='1.2.840.113549.1.7.2' and len(obj['signer_infos'])==1,'SignedData')
    si=obj['signer_infos'][0];attrs=si['signed_attrs']
    check(si['sid'].chosen.native==b's' and si['signature_algorithm']['algorithm'].dotted=='2.16.840.1.101.3.4.3.18','signer')
    check(si['digest_algorithm']['algorithm'].dotted=='2.16.840.1.101.3.4.2.3' and len(attrs)==3,'digest algorithm/attrs')
    check(attr(attrs,'1.2.840.113549.1.9.4').native==hashlib.sha512(message).digest(),'signed digest')
    metadata(core.OctetString.load(attr(attrs,BIND).dump()).native,binding(profile,'signature',key=locator('s','signature'),representation='message'))
    with tempfile.TemporaryDirectory() as d:
        p=pathlib.Path(d);(p/'attrs').write_bytes(attrs.untag().dump());(p/'sig').write_bytes(si['signature'].native)
        run('pkeyutl','-verify','-rawin','-pubin','-inkey',fixture_dir/'s.public.pem','-in',p/'attrs','-sigfile',p/'sig')
    return message
if profile=='sha256-v1':
    check(wire==hashlib.sha256(message).hexdigest().encode(),'SHA-256');result=message
elif profile.startswith('cms-a256gcm-'):result=cms_envelope()
elif profile=='cose-a256gcm-direct-v1':result=cose(wire,bytes(range(64,96)),binding(profile,'envelope',mode='direct',key=locator('d','data')));check(result==message,'direct plaintext')
elif profile=='cose-a256gcm-wrap-v1':
    if 'encapsulation' in payload:
        encapsulation=bytes.fromhex(payload['encapsulation']);loc=locator('r1','recipient')
        result=cose(wire,standalone(encapsulation),binding(profile,'wrapped-key',key=loc,recipient=loc,dataPurpose='p',encapsulationDigest=hashlib.sha256(encapsulation).hexdigest()))
    else:result=cose(wire,bytes(range(128,160)),binding(profile,'wrapped-key',key=locator('w','wrapping'),dataPurpose='p'))
    check(len(result)==32,'data key length')
elif profile=='cms-mldsa65-v1':result=signature()
else:raise ValueError('unsupported fixture profile')
# Only synthetic outputs are returned to the test harness; never operational material.
print(json.dumps({'result':result.hex()}))

