"use strict";(()=>{var e={};e.id=2368,e.ids=[2368],e.modules={53524:e=>{e.exports=require("@prisma/client")},20399:e=>{e.exports=require("next/dist/compiled/next-server/app-page.runtime.prod.js")},30517:e=>{e.exports=require("next/dist/compiled/next-server/app-route.runtime.prod.js")},78893:e=>{e.exports=require("buffer")},84770:e=>{e.exports=require("crypto")},76162:e=>{e.exports=require("stream")},21764:e=>{e.exports=require("util")},30236:(e,r,t)=>{t.r(r),t.d(r,{originalPathname:()=>y,patchFetch:()=>E,requestAsyncStorage:()=>m,routeModule:()=>f,serverHooks:()=>g,staticGenerationAsyncStorage:()=>p});var n={};t.r(n),t.d(n,{GET:()=>T,dynamic:()=>l});var i=t(49303),a=t(88716),s=t(60670),o=t(87070),c=t(13538),u=t(95456);function d(e){return e?e.replace(/\\/g,"\\\\").replace(/\(/g,"\\(").replace(/\)/g,"\\)"):""}let l="force-dynamic";async function T(e,{params:r}){try{let t=e.cookies.get("ngta_session")?.value,n=e.headers.get("authorization"),i=t||(n?.startsWith("Bearer ")?n.substring(7):null);if(!i)return o.NextResponse.json({success:!1,error:{message:"Authentication required"}},{status:401});let a=(0,u.WX)(i);if(!a||!a.userId)return o.NextResponse.json({success:!1,error:{message:"Invalid or expired session token"}},{status:401});let s=await c._.user.findUnique({where:{id:a.userId},select:{id:!0,fullName:!0,roles:!0,isActive:!0}});if(!s||!s.isActive)return o.NextResponse.json({success:!1,error:{message:"User account inactive or not found"}},{status:401});let l=r.id,T=await c._.certificate.findFirst({where:{OR:[{id:l},{certificateNumber:l}]},include:{course:!0,user:!0,template:!0}});if(!T)return o.NextResponse.json({success:!1,error:{message:"Certificate not found"}},{status:404});let f=s.roles.split(",").map(e=>e.trim()),m=f.includes("ADMIN")||f.includes("SUPER_ADMIN");if(T.userId!==s.id&&!m)return o.NextResponse.json({success:!1,error:{message:"Forbidden: You are not authorized to download this certificate"}},{status:403});let p=new Date(T.issuedAt).toLocaleDateString("en-US",{year:"numeric",month:"long",day:"numeric"}),g=function(e){let r=e.recipientName||"Valued Learner",t=e.courseTitle||"Masterclass Accreditation",n=e.certNumber||"NGTA-CERT",i=e.issueDate||new Date().toLocaleDateString("en-US",{year:"numeric",month:"long",day:"numeric"}),a=e.signatoryName||"Vikram Sharma",s=e.signatoryTitle||"Academy Director, NextGen Testing Academy",o=!!e.isRevoked,c="";c+=`0.985 0.985 0.992 rg
0 0 842 595 re f
0.059 0.169 0.361 RG
4 w
22 22 798 551 re S
0.831 0.627 0.090 RG
1.5 w
28 28 786 539 re S
0.831 0.627 0.090 RG
2 w
34 34 m 58 34 l S
34 34 m 34 58 l S
808 34 m 784 34 l S
808 34 m 808 58 l S
34 561 m 58 561 l S
34 561 m 34 537 l S
808 561 m 784 561 l S
808 561 m 808 537 l S
`,o&&(c+=`BT
/F2 36 Tf
0.85 0.15 0.15 rg
230 460 Td
(${d("*** CERTIFICATE REVOKED ***")}) Tj
ET
`),c+=`BT
/F2 22 Tf
0.059 0.169 0.361 rg
270 512 Td
(${d("NEXTGEN TESTING ACADEMY")}) Tj
ET
BT
/F1 10.5 Tf
0.40 0.45 0.55 rg
240 492 Td
(${d("CERTIFICATE OF TECHNICAL MASTERY & SDET EXCELLENCE")}) Tj
ET
0.831 0.627 0.090 RG
1 w
160 478 m 682 478 l S
BT
/F1 11 Tf
0.45 0.48 0.52 rg
345 442 Td
(${d("This is officially conferred to")}) Tj
ET
BT
/F2 26 Tf
0.08 0.12 0.22 rg
250 402 Td
(${d(r)}) Tj
ET
0.831 0.627 0.090 RG
1.5 w
200 392 m 642 392 l S
BT
/F1 11 Tf
0.30 0.35 0.42 rg
165 362 Td
(${d("for demonstrating technical excellence and successfully passing all rigorous examinations in")}) Tj
ET
BT
/F2 18 Tf
0.059 0.169 0.361 rg
190 328 Td
(${d(t)}) Tj
ET
0.94 0.96 0.98 rg
150 225 542 58 re f
0.82 0.86 0.92 RG
1 w
150 225 542 58 re S
BT
/F2 10 Tf
0.15 0.20 0.30 rg
170 258 Td
(${d("Credential ID: "+n)}) Tj
ET
BT
/F1 9.5 Tf
0.40 0.45 0.52 rg
170 238 Td
(${d("Issued: "+i)}) Tj
ET
BT
/F2 10 Tf
`+(o?"0.85 0.15 0.15 rg\n":"0.08 0.55 0.32 rg\n")+"470 258 Td\n"+`(${d(o?"Status: REVOKED":"Verification: Cryptographically Verified")}) Tj
`+"ET\nBT\n/F1 9.5 Tf\n0.40 0.45 0.52 rg\n470 238 Td\n"+`(${d("NextGen Testing Academy Public Registry")}) Tj
`+"ET\n0.65 0.70 0.76 RG\n1 w\n150 145 m 350 145 l S\n492 145 m 692 145 l S\nBT\n/F2 11 Tf\n0.12 0.15 0.22 rg\n150 130 Td\n"+`(${d(a)}) Tj
`+"ET\nBT\n/F1 9 Tf\n0.40 0.45 0.52 rg\n150 115 Td\n"+`(${d(s)}) Tj
`+"ET\nBT\n/F2 11 Tf\n0.12 0.15 0.22 rg\n492 130 Td\n"+`(${d("Board of Technical Examiners")}) Tj
`+"ET\nBT\n/F1 9 Tf\n0.40 0.45 0.52 rg\n492 115 Td\n"+`(${d("NextGen Testing Academy Quality Council")}) Tj
`+"ET\n";let u=Buffer.from(c,"binary"),l=[];l[1]=Buffer.from("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n","binary"),l[2]=Buffer.from("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n","binary"),l[3]=Buffer.from(`3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>
endobj
`,"binary"),l[4]=Buffer.from("4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n","binary"),l[5]=Buffer.from("5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n","binary"),l[6]=Buffer.concat([Buffer.from(`6 0 obj
<< /Length ${u.length} >>
stream
`,"binary"),u,Buffer.from("endstream\nendobj\n","binary")]);let T=Buffer.from("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n","binary"),f=[T],m=[0],p=T.length;for(let e=1;e<=6;e++)m[e]=p,f.push(l[e]),p+=l[e].length;let g=p,y="xref\n";y+="0 7\n0000000000 65535 f \n";for(let e=1;e<=6;e++)y+=String(m[e]).padStart(10,"0")+" 00000 n \n";return y+="trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n"+String(g)+"\n%%EOF\n",f.push(Buffer.from(y,"binary")),Buffer.concat(f)}({recipientName:T.recipientName,courseTitle:T.courseTitle,certNumber:T.certificateNumber,issueDate:p,signatoryName:T.template?.signatoryName||"Vikram Sharma",signatoryTitle:T.template?.signatoryTitle||"Academy Director, NextGen Testing Academy",qrVerificationUrl:T.qrVerificationUrl,isRevoked:T.isRevoked});return new o.NextResponse(new Uint8Array(g),{status:200,headers:{"Content-Type":"application/pdf","Content-Disposition":`attachment; filename="Certificate-${T.certificateNumber}.pdf"`,"Content-Length":g.length.toString(),"Cache-Control":"private, no-cache, no-store, must-revalidate"}})}catch(e){return console.error("Certificate download error:",e),o.NextResponse.json({success:!1,error:{message:"Failed to generate certificate PDF"}},{status:500})}}let f=new i.AppRouteRouteModule({definition:{kind:a.x.APP_ROUTE,page:"/api/v1/certificates/[id]/download/route",pathname:"/api/v1/certificates/[id]/download",filename:"route",bundlePath:"app/api/v1/certificates/[id]/download/route"},resolvedPagePath:"C:\\Users\\chinm\\.gemini\\antigravity\\scratch\\NGTA-LMS-main\\NGTA-LMS-main\\src\\app\\api\\v1\\certificates\\[id]\\download\\route.ts",nextConfigOutput:"",userland:n}),{requestAsyncStorage:m,staticGenerationAsyncStorage:p,serverHooks:g}=f,y="/api/v1/certificates/[id]/download/route";function E(){return(0,s.patchFetch)({serverHooks:g,staticGenerationAsyncStorage:p})}},95456:(e,r,t)=>{t.d(r,{Id:()=>m,Oe:()=>d,RA:()=>l,WX:()=>T,c_:()=>u,uE:()=>f,yr:()=>p});var n=t(42023),i=t.n(n),a=t(41482),s=t.n(a),o=t(13538);let c=process.env.JWT_SECRET||"ngta_lms_super_secure_jwt_secret_key_2026_dev_key";async function u(e){let r=await i().genSalt(10);return i().hash(e,r)}async function d(e,r){return i().compare(e,r)}function l(e,r="7d"){return s().sign(e,c,{expiresIn:r})}function T(e){try{return s().verify(e,c)}catch{return null}}function f(e,r){return s().sign({userId:e,email:r,purpose:"password_reset"},c,{expiresIn:"1h"})}function m(e){try{let r=s().verify(e,c);if("password_reset"!==r.purpose)return null;return r}catch{return null}}async function p(e){try{let r={...e.metadata||{},...e.actor?{actor:e.actor}:{}};await o._.auditEvent.create({data:{actorUserId:e.userId||null,action:e.action,entityType:e.entity,entityId:e.entityId||"N/A",ipAddress:e.ipAddress||"127.0.0.1",metadata:JSON.stringify(r)}})}catch(e){console.error("Failed to log security audit event:",e)}}},13538:(e,r,t)=>{t.d(r,{_:()=>i});var n=t(53524);let i=globalThis.prisma??new n.PrismaClient({log:["error"]})}};var r=require("../../../../../../webpack-runtime.js");r.C(e);var t=e=>r(r.s=e),n=r.X(0,[8948,5972,6944],()=>t(30236));module.exports=n})();