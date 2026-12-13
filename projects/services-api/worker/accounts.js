// Invoked only after the main router has authenticated an ADMIN session.
// Public registration is intentionally unavailable, including to signed-in users.
export async function adminAccountsRoute(request,env,url,h){
 const {fail,response,jsonBody,passwordHash,rate,cleanText}=h;
 if(url.pathname!=='/api/admin/lbds/users'||request.method!=='POST')return null;
 await rate(env,request,'vacata-admin-create',40,3600000);
 const d=await jsonBody(request,6000);
 if(d.consent!==true||!['adult','guardian'].includes(d.ageConsent))fail(400,'consent_required','Registra la autorización del titular o de su acudiente.');
 const username=cleanText(d.username,32,true).toLowerCase(),alias=cleanText(d.alias,24,true),email=cleanText(d.email||'',120),city=cleanText(d.city||'',80);
 if(!/^[a-z0-9_]{4,32}$/.test(username)||alias.length<2||typeof d.password!=='string'||d.password.length<14||d.password.length>128||email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))fail(400,'invalid_input','Revisa el usuario, el alias y la contraseña (mínimo 14 caracteres).');
 // Device binding happens on the user's first successful login. ADMIN never
 // supplies, sees or overwrites a browser identifier as part of account creation.
 const id=crypto.randomUUID(),createdAt=new Date().toISOString(),guardian=d.ageConsent==='guardian';
 try{
  await env.DB.prepare('INSERT INTO lbds_users(id,username,alias,email,city,password_hash,guardian,consent_version,created_at) VALUES(?,?,?,?,?,?,?,?,?)').bind(id,username,alias,email,city,await passwordHash(d.password),guardian?1:0,'2026-12-admin-created',createdAt).run();
 }catch(e){if(String(e).includes('UNIQUE'))fail(409,'account_exists','Ese nombre de usuario ya existe.');throw e;}
 return response({ok:true,user:{id,username,alias,guardian,createdAt}},201);
}
