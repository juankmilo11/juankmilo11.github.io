// Standalone protocol fixture. Backend tests can run from the Site source
// repository without a frontend checkout; browser QA exercises social.js itself.
const utf8=new TextEncoder();
const aad=(id,sender,senderKey,recipient,recipientKey)=>utf8.encode(JSON.stringify([1,id,sender,senderKey,recipient,recipientKey]));
const publicShape=jwk=>({kty:'EC',crv:'P-256',x:jwk.x,y:jwk.y});
export async function createSocialIdentity(){
 const pair=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},false,['deriveKey']);
 return {keyId:crypto.randomUUID(),privateKey:pair.privateKey,publicKey:publicShape(await crypto.subtle.exportKey('jwk',pair.publicKey))};
}
async function keyFor(own,remote){
 const remoteKey=await crypto.subtle.importKey('jwk',publicShape(remote),{name:'ECDH',namedCurve:'P-256'},false,[]);
 return crypto.subtle.deriveKey({name:'ECDH',public:remoteKey},own.privateKey,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
export async function encryptSocialMessage(own,sender,recipient,id,text){
 const iv=crypto.getRandomValues(new Uint8Array(12)),key=await keyFor(own,recipient.publicKey);
 const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(id,sender,own.keyId,recipient.id,recipient.keyId),tagLength:128},key,utf8.encode(JSON.stringify({v:1,text})));
 return {recipientId:recipient.id,keyId:recipient.keyId,iv:Buffer.from(iv).toString('base64url'),ciphertext:Buffer.from(encrypted).toString('base64url')};
}
export async function decryptSocialMessage(own,recipient,message){
 if(message.recipientKeyId!==own.keyId)throw Error('Wrong recipient key');
 const key=await keyFor(own,message.publicKey);
 const decoded=await crypto.subtle.decrypt({name:'AES-GCM',iv:Buffer.from(message.iv,'base64url'),additionalData:aad(message.id,message.from,message.keyId,recipient,own.keyId),tagLength:128},key,Buffer.from(message.ciphertext,'base64url'));
 const payload=JSON.parse(Buffer.from(decoded).toString('utf8'));
 if(payload.v!==1||typeof payload.text!=='string'||!payload.text.trim()||[...payload.text].length>280)throw Error('Invalid payload');
 return payload.text;
}
