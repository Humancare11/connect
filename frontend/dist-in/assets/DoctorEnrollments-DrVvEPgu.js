const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/country-BNN3QYcJ.js","assets/rolldown-runtime-COnpUsM8.js","assets/utils-lIwxLPLi.js","assets/state-BvG7d7uB.js"])))=>i.map(i=>d[i]);
import{a as e}from"./rolldown-runtime-COnpUsM8.js";import{_ as t,g as n,l as r,m as i,p as a}from"./vendor-react-DB4Jzlvk.js";import{t as o}from"./api-CvzMHLsy.js";import{t as s}from"./country-BNN3QYcJ.js";import{t as c}from"./directUpload-DTYVlXnO.js";import{i as l,n as u,r as d,t as f}from"./PhoneInputField-CZnymEYC.js";var p=e(t(),1),m=e(n(),1),h=i(),g=[`January`,`February`,`March`,`April`,`May`,`June`,`July`,`August`,`September`,`October`,`November`,`December`],_=[`S`,`M`,`T`,`W`,`T`,`F`,`S`],v={position:`absolute`,width:1,height:1,padding:0,margin:-1,overflow:`hidden`,clip:`rect(0, 0, 0, 0)`,whiteSpace:`nowrap`,border:0};function y(e,t){let n=new Date(e,t,1).getDay(),r=new Date(e,t+1,0).getDate(),i=[],a=[];for(let e=0;e<n;e++)a.push(null);for(let e=1;e<=r;e++)a.push(e),a.length===7&&(i.push(a),a=[]);if(a.length){for(;a.length<7;)a.push(null);i.push(a)}return i}function b({id:e,name:t,value:n,onChange:r,min:i=`1880-01-01`,max:a,placeholder:o=`Select date of birth`}){let s=new Date,c=a||s.toISOString().slice(0,10),l=()=>{if(n&&n.length===10){let[e,t]=n.split(`-`).map(Number);if(e>0)return{year:e,month:t-1}}return{year:s.getFullYear()-30,month:s.getMonth()}},[u,d]=(0,p.useState)(!1),[f,b]=(0,p.useState)(()=>l().year),[x,S]=(0,p.useState)(()=>l().month),[C,ee]=(0,p.useState)({top:0,left:0}),w=(0,p.useRef)(null),te=(0,p.useRef)(null),T=parseInt(i.slice(0,4)),ne=parseInt(c.slice(0,4)),re=[];for(let e=ne;e>=T;e--)re.push(e);let E=n&&n.length===10?new Date(n+`T00:00:00`):null,ie=(0,p.useMemo)(()=>y(f,x),[f,x]),D=(e,t,n)=>`${e}-${String(t+1).padStart(2,`0`)}-${String(n).padStart(2,`0`)}`,O=e=>{if(!e)return!0;let t=D(f,x,e);return!!(i&&t<i||c&&t>c)},ae=()=>{if(!u&&w.current){let e=w.current.getBoundingClientRect();ee({top:e.bottom+window.scrollY+4,left:e.left+window.scrollX})}d(e=>!e)},oe=e=>{!e||O(e)||(r(D(f,x,e)),d(!1))},k=()=>{r(``),d(!1)},A=()=>{x===0?(b(e=>e-1),S(11)):S(e=>e-1)},j=()=>{x===11?(b(e=>e+1),S(0)):S(e=>e+1)},se=D(x===0?f-1:f,x===0?11:x-1,1)>=i,ce=D(x===11?f+1:f,x===11?0:x+1,1)<=c;(0,p.useEffect)(()=>{if(!u)return;let e=e=>{w.current?.contains(e.target)||te.current?.contains(e.target)||d(!1)};return document.addEventListener(`mousedown`,e),()=>document.removeEventListener(`mousedown`,e)},[u]),(0,p.useEffect)(()=>{let e=l();b(e.year),S(e.month)},[n]);let M=E?E.toLocaleDateString(`en-GB`,{day:`numeric`,month:`long`,year:`numeric`}):``,le=s.getFullYear(),ue=s.getMonth(),de=s.getDate();return(0,h.jsxs)(h.Fragment,{children:[(0,h.jsx)(`style`,{children:`
        @keyframes dpDrop {
          from { opacity:0; transform:translateY(-6px) scale(0.97); }
          to   { opacity:1; transform:translateY(0) scale(1); }
        }
        .dp-cell {
          width:40px; height:40px; border:1.5px solid #e2e8f0;
          background:#fff; cursor:pointer; font-size:13px;
          font-family: inherit; color:#334155; border-radius:8px;
          display:flex; align-items:center; justify-content:center;
          transition:all 0.12s; font-weight:500;
        }
        .dp-cell:hover:not(.dp-dis) {
          background:#eff6ff; border-color:#93c5fd; color:#1d4ed8;
        }
        .dp-cell.dp-today {
          border-color:#3b82f6; color:#1d4ed8; font-weight:700; background:#eff6ff;
        }
        .dp-cell.dp-sel {
          background:#2563eb; border-color:#2563eb; color:#fff;
          font-weight:700; box-shadow:0 2px 8px rgba(37,99,235,0.3);
        }
        .dp-cell.dp-dis {
          opacity:0.25; cursor:default; border-color:#f1f5f9;
        }
        .dp-hdr-sel {
          height:34px; border:1.5px solid #e2e8f0; border-radius:8px;
          padding:0 28px 0 10px; font-size:13px; font-weight:600;
          font-family: inherit; color:#0f172a; background:#f8fafc;
          cursor:pointer; outline:none; appearance:none;
          background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%2364748b' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E");
          background-repeat:no-repeat; background-position:right 8px center;
          transition:border-color 0.15s;
        }
        .dp-hdr-sel:focus { border-color:#3b82f6; box-shadow:0 0 0 3px rgba(37,99,235,0.1); }
        .dp-nav-btn {
          width:30px; height:30px; border:1.5px solid #e2e8f0; border-radius:8px;
          background:#f8fafc; cursor:pointer; display:flex; align-items:center;
          justify-content:center; transition:all 0.12s; flex-shrink:0;
        }
        .dp-nav-btn:hover:not(:disabled) { background:#eff6ff; border-color:#93c5fd; }
        .dp-nav-btn:disabled { opacity:0.3; cursor:default; }
      `}),(0,h.jsxs)(`div`,{ref:w,style:{position:`relative`,width:`100%`},children:[(0,h.jsxs)(`div`,{role:`button`,tabIndex:0,onKeyDown:e=>{e.target===e.currentTarget&&(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),ae(e))},id:e,onClick:ae,style:{display:`flex`,alignItems:`center`,width:`100%`,height:46,padding:`0 14px`,gap:10,border:u?`1.5px solid #2563eb`:`1.5px solid #cbd5e1`,borderRadius:10,background:`#fff`,cursor:`pointer`,fontSize:14,fontFamily:`inherit`,color:E?`#0f172a`:`#9ca3af`,boxShadow:u?`0 0 0 3px rgba(37,99,235,0.1)`:`0 1px 3px rgba(0,0,0,0.05)`,transition:`all 0.2s`,userSelect:`none`},children:[(0,h.jsxs)(`svg`,{width:`17`,height:`17`,viewBox:`0 0 24 24`,fill:`none`,stroke:`#64748b`,strokeWidth:`1.8`,strokeLinecap:`round`,strokeLinejoin:`round`,style:{flexShrink:0},children:[(0,h.jsx)(`rect`,{x:`3`,y:`4`,width:`18`,height:`18`,rx:`2`}),(0,h.jsx)(`line`,{x1:`16`,y1:`2`,x2:`16`,y2:`6`}),(0,h.jsx)(`line`,{x1:`8`,y1:`2`,x2:`8`,y2:`6`}),(0,h.jsx)(`line`,{x1:`3`,y1:`10`,x2:`21`,y2:`10`})]}),(0,h.jsx)(`span`,{style:{flex:1},children:M||o}),E&&(0,h.jsx)(`button`,{type:`button`,onClick:e=>{e.stopPropagation(),k()},style:{background:`none`,border:`none`,cursor:`pointer`,padding:2,color:`#94a3b8`,display:`flex`},children:(0,h.jsxs)(`svg`,{width:`14`,height:`14`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,strokeWidth:`2.2`,strokeLinecap:`round`,children:[(0,h.jsx)(`line`,{x1:`18`,y1:`6`,x2:`6`,y2:`18`}),(0,h.jsx)(`line`,{x1:`6`,y1:`6`,x2:`18`,y2:`18`})]})}),(0,h.jsx)(`svg`,{width:`10`,height:`6`,viewBox:`0 0 10 6`,fill:`none`,style:{flexShrink:0,color:`#64748b`,transition:`transform 0.18s`,transform:u?`rotate(180deg)`:`none`},children:(0,h.jsx)(`path`,{d:`M1 1l4 4 4-4`,stroke:`currentColor`,strokeWidth:`1.6`,strokeLinecap:`round`})})]}),u&&(0,m.createPortal)((0,h.jsxs)(`div`,{ref:te,style:{position:`absolute`,top:C.top,left:C.left,width:320,background:`#fff`,border:`1.5px solid #e2e8f0`,borderRadius:14,boxShadow:`0 16px 48px rgba(0,0,0,0.13), 0 4px 16px rgba(0,0,0,0.07)`,zIndex:999999,overflow:`hidden`,animation:`dpDrop 0.2s cubic-bezier(0.34,1.3,0.64,1)`,fontFamily:`inherit`},children:[(0,h.jsxs)(`div`,{style:{display:`flex`,alignItems:`center`,gap:6,padding:`14px 14px 10px`},children:[(0,h.jsx)(`button`,{type:`button`,className:`dp-nav-btn`,onClick:A,disabled:!se,children:(0,h.jsx)(`svg`,{width:`14`,height:`14`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,strokeWidth:`2.2`,strokeLinecap:`round`,children:(0,h.jsx)(`polyline`,{points:`15 18 9 12 15 6`})})}),e&&(0,h.jsx)(`label`,{htmlFor:`${e}-month`,style:v,children:`Month`}),(0,h.jsx)(`select`,{id:e?`${e}-month`:void 0,name:t?`${t}Month`:void 0,className:`dp-hdr-sel`,style:{flex:`1.4`},value:x,onChange:e=>S(Number(e.target.value)),children:g.map((e,t)=>(0,h.jsx)(`option`,{value:t,children:e},e))}),e&&(0,h.jsx)(`label`,{htmlFor:`${e}-year`,style:v,children:`Year`}),(0,h.jsx)(`select`,{id:e?`${e}-year`:void 0,name:t?`${t}Year`:void 0,className:`dp-hdr-sel`,style:{flex:`1`},value:f,onChange:e=>b(Number(e.target.value)),children:re.map(e=>(0,h.jsx)(`option`,{value:e,children:e},e))}),(0,h.jsx)(`button`,{type:`button`,className:`dp-nav-btn`,onClick:j,disabled:!ce,children:(0,h.jsx)(`svg`,{width:`14`,height:`14`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,strokeWidth:`2.2`,strokeLinecap:`round`,children:(0,h.jsx)(`polyline`,{points:`9 18 15 12 9 6`})})})]}),(0,h.jsx)(`div`,{style:{display:`grid`,gridTemplateColumns:`repeat(7,1fr)`,padding:`0 10px 4px`,textAlign:`center`},children:_.map((e,t)=>(0,h.jsx)(`div`,{style:{fontSize:11,fontWeight:700,color:`#94a3b8`,padding:`2px 0`,letterSpacing:`0.5px`},children:e},t))}),(0,h.jsx)(`div`,{style:{padding:`0 10px 10px`},children:ie.map((e,t)=>(0,h.jsx)(`div`,{style:{display:`grid`,gridTemplateColumns:`repeat(7,1fr)`,gap:2,justifyItems:`center`,marginBottom:2},children:e.map((e,t)=>{if(e===null)return(0,h.jsx)(`div`,{style:{width:40,height:40}},t);let n=O(e),r=E&&E.getDate()===e&&E.getMonth()===x&&E.getFullYear()===f;return(0,h.jsx)(`button`,{type:`button`,className:`dp-cell${e===de&&x===ue&&f===le&&!r?` dp-today`:``}${r?` dp-sel`:``}${n?` dp-dis`:``}`,onClick:()=>oe(e),disabled:n,children:e},t)})},t))}),(0,h.jsxs)(`div`,{style:{borderTop:`1px solid #f1f5f9`,padding:`10px 14px`,display:`flex`,justifyContent:`space-between`,alignItems:`center`},children:[(0,h.jsx)(`span`,{style:{fontSize:13,color:E?`#1d4ed8`:`#94a3b8`,fontWeight:E?600:400},children:E?E.toLocaleDateString(`en-GB`,{day:`numeric`,month:`long`,year:`numeric`}):`No date selected`}),(0,h.jsx)(`button`,{type:`button`,onClick:()=>d(!1),style:{background:`none`,border:`none`,fontSize:13,fontWeight:600,color:`#64748b`,cursor:`pointer`,padding:`4px 8px`,fontFamily:`inherit`},children:`Close`})]})]}),document.body)]})]})}var x=[`General Practice`,`Internal Medicine`,`Cardiology`,`Dermatology`,`Endocrinology`,`Gastroenterology`,`Neurology`,`Oncology`,`Ophthalmology`,`Orthopedics`,`Pediatrics`,`Psychiatry`,`Pulmonology`,`Radiology`,`Surgery`,`Urology`,`OB/GYN`,`Emergency Medicine`,`Anesthesiology`,`Pathology`,`Other`],S=[`MD`,`DO`,`NP`,`PA`,`Other`],C=[`Monday`,`Tuesday`,`Wednesday`,`Thursday`,`Friday`,`Saturday`,`Sunday`],ee=(e,t)=>{let n=String(e||``).replace(/\D/g,``),r=String(t?.dial||t?.dialCode||``).replace(/\D/g,``);return r?{countryCode:`+${r}`,phone:n.startsWith(r)?n.slice(r.length):n}:{countryCode:``,phone:n}},w=e=>{if(!e)return`auto`;let t=String(e).replace(/\D/g,``);return f.find(e=>e.dial===t)?.code||`auto`},te={US:{label:`State`,plural:`States`,items:`Alabama.Alaska.Arizona.Arkansas.California.Colorado.Connecticut.Delaware.District of Columbia.Florida.Georgia.Hawaii.Idaho.Illinois.Indiana.Iowa.Kansas.Kentucky.Louisiana.Maine.Maryland.Massachusetts.Michigan.Minnesota.Mississippi.Missouri.Montana.Nebraska.Nevada.New Hampshire.New Jersey.New Mexico.New York.North Carolina.North Dakota.Ohio.Oklahoma.Oregon.Pennsylvania.Rhode Island.South Carolina.South Dakota.Tennessee.Texas.Utah.Vermont.Virginia.Washington.West Virginia.Wisconsin.Wyoming`.split(`.`)},IN:{label:`State/UT`,plural:`States/UTs`,items:`Andhra Pradesh.Arunachal Pradesh.Assam.Bihar.Chhattisgarh.Delhi.Goa.Gujarat.Haryana.Himachal Pradesh.Jammu & Kashmir.Jharkhand.Karnataka.Kerala.Ladakh.Madhya Pradesh.Maharashtra.Manipur.Meghalaya.Mizoram.Nagaland.Odisha.Puducherry.Punjab.Rajasthan.Sikkim.Tamil Nadu.Telangana.Tripura.Uttar Pradesh.Uttarakhand.West Bengal.Chandigarh`.split(`.`)},AU:{label:`State/Territory`,plural:`States/Territories`,items:[`New South Wales`,`Victoria`,`Queensland`,`South Australia`,`Western Australia`,`Tasmania`,`Northern Territory`,`Australian Capital Territory`]},CA:{label:`Province/Territory`,plural:`Provinces/Territories`,items:[`Alberta`,`British Columbia`,`Manitoba`,`New Brunswick`,`Newfoundland and Labrador`,`Northwest Territories`,`Nova Scotia`,`Nunavut`,`Ontario`,`Prince Edward Island`,`Quebec`,`Saskatchewan`,`Yukon`]},DE:{label:`Bundesland`,plural:`Bundesländer`,items:[`Baden-Württemberg`,`Bavaria`,`Berlin`,`Brandenburg`,`Bremen`,`Hamburg`,`Hesse`,`Lower Saxony`,`Mecklenburg-Vorpommern`,`North Rhine-Westphalia`,`Rhineland-Palatinate`,`Saarland`,`Saxony`,`Saxony-Anhalt`,`Schleswig-Holstein`,`Thuringia`]},BR:{label:`State`,plural:`States`,items:`Acre.Alagoas.Amapá.Amazonas.Bahia.Ceará.Distrito Federal.Espírito Santo.Goiás.Maranhão.Mato Grosso.Mato Grosso do Sul.Minas Gerais.Pará.Paraíba.Paraná.Pernambuco.Piauí.Rio de Janeiro.Rio Grande do Norte.Rio Grande do Sul.Rondônia.Roraima.Santa Catarina.São Paulo.Sergipe.Tocantins`.split(`.`)},MX:{label:`State`,plural:`States`,items:`Aguascalientes.Baja California.Baja California Sur.Campeche.Chiapas.Chihuahua.Ciudad de México.Coahuila.Colima.Durango.Guanajuato.Guerrero.Hidalgo.Jalisco.México.Michoacán.Morelos.Nayarit.Nuevo León.Oaxaca.Puebla.Querétaro.Quintana Roo.San Luis Potosí.Sinaloa.Sonora.Tabasco.Tamaulipas.Tlaxcala.Veracruz.Yucatán.Zacatecas`.split(`.`)},NG:{label:`State`,plural:`States`,items:`Abia.Adamawa.Akwa Ibom.Anambra.Bauchi.Bayelsa.Benue.Borno.Cross River.Delta.Ebonyi.Edo.Ekiti.Enugu.FCT Abuja.Gombe.Imo.Jigawa.Kaduna.Kano.Katsina.Kebbi.Kogi.Kwara.Lagos.Nasarawa.Niger.Ogun.Ondo.Osun.Oyo.Plateau.Rivers.Sokoto.Taraba.Yobe.Zamfara`.split(`.`)}},T=`America/New_York (EST/EDT).America/Chicago (CST/CDT).America/Denver (MST/MDT).America/Los_Angeles (PST/PDT).America/Anchorage (AKST).Pacific/Honolulu (HST).America/Toronto (EST/EDT).America/Vancouver (PST/PDT).America/Sao_Paulo (BRT).America/Argentina/Buenos_Aires (ART).America/Mexico_City (CST/CDT).America/Bogota (COT).America/Lima (PET).Europe/London (GMT/BST).Europe/Paris (CET/CEST).Europe/Berlin (CET/CEST).Europe/Madrid (CET/CEST).Europe/Rome (CET/CEST).Europe/Amsterdam (CET/CEST).Europe/Stockholm (CET/CEST).Europe/Moscow (MSK).Europe/Istanbul (TRT).Europe/Athens (EET/EEST).Europe/Bucharest (EET/EEST).Europe/Warsaw (CET/CEST).Africa/Cairo (EET).Africa/Lagos (WAT).Africa/Nairobi (EAT).Africa/Johannesburg (SAST).Africa/Casablanca (WET).Africa/Accra (GMT).Africa/Abidjan (GMT).Africa/Addis_Ababa (EAT).Africa/Dar_es_Salaam (EAT).Asia/Dubai (GST).Asia/Riyadh (AST).Asia/Baghdad (AST).Asia/Tehran (IRST).Asia/Kuwait (AST).Asia/Muscat (GST).Asia/Bahrain (AST).Asia/Kolkata (IST).Asia/Kathmandu (NPT).Asia/Dhaka (BST).Asia/Karachi (PKT).Asia/Colombo (IST).Asia/Kabul (AFT).Asia/Bangkok (ICT).Asia/Jakarta (WIB).Asia/Yangon (MMT).Asia/Singapore (SGT).Asia/Kuala_Lumpur (MYT).Asia/Manila (PHT).Asia/Phnom_Penh (ICT).Asia/Ho_Chi_Minh (ICT).Asia/Vientiane (ICT).Asia/Hong_Kong (HKT).Asia/Shanghai (CST).Asia/Taipei (CST).Asia/Seoul (KST).Asia/Tokyo (JST).Asia/Tashkent (UZT).Asia/Almaty (ALMT).Asia/Yekaterinburg (YEKT).Australia/Sydney (AEST/AEDT).Australia/Melbourne (AEST/AEDT).Australia/Brisbane (AEST).Australia/Adelaide (ACST/ACDT).Australia/Perth (AWST).Pacific/Auckland (NZST/NZDT).Pacific/Fiji (FJT).Pacific/Guam (ChST).Other`.split(`.`),ne=[`English`,`Spanish`,`French`,`German`,`Arabic`,`Hindi`,`Portuguese`,`Chinese (Mandarin)`,`Chinese (Cantonese)`,`Japanese`,`Korean`,`Italian`,`Russian`,`Dutch`,`Turkish`,`Urdu`,`Bengali`,`Tamil`,`Telugu`,`Swahili`,`Other`],re=[`Male`,`Female`,`Others`],E=e=>e?s.getCountryByCode(e)?.name||e:``,ie=`


:root {
  --navy: #223A5E;
  --teal: #13338e;
  --gold: #C97B1A;
  --bg: #F4F7FB;
  --section-tint: #DCE6F2;
  --white: #FFFFFF;
  --gray-50: #F8FAFC;
  --gray-100: #F1F5F9;
  --gray-200: #E2E8F0;
  --gray-300: #CBD5E1;
  --gray-400: #94A3B8;
  --gray-500: #64748B;
  --gray-600: #475569;
  --gray-700: #334155;
  --red: #DC2626;
  --green: #16A34A;
  --amber: #D97706;
  --radius: 16px;
  --radius-sm: 10px;
  --radius-xs: 6px;
  --shadow-sm: 0 1px 3px rgba(34,58,94,0.06);
  --shadow-md: 0 4px 16px rgba(34,58,94,0.08);
  --shadow-lg: 0 8px 32px rgba(34,58,94,0.12);
  --shadow-xl: 0 16px 48px rgba(34,58,94,0.16);
  --transition: 0.25s cubic-bezier(0.4,0,0.2,1);
}

* { margin:0; padding:0; box-sizing:border-box; }
body, html {
  font-family: var(--font-secondary);
  background: var(--bg);
  color: var(--navy);
  -webkit-font-smoothing: antialiased;
}
h1,h2,h3,h4,h5,h6 {
  font-family: var(--font-primary);
  font-weight: 700;
  letter-spacing: -0.02em;
}
.wizard-root {
  min-height: 100vh;
  background: var(--bg);
  padding-bottom: 40px;
  display: flex;
  flex-direction: column;
}

/* ─── Top Bar ─── */
.top-bar {
  background: var(--navy); padding: 14px 32px;
  display: flex; align-items: center; justify-content: space-between;
  position: sticky; top: 0; z-index: 100;
}
.top-bar-logo {
  font-family: var(--font-primary); font-weight: 800;
  font-size: 18px; color: var(--white); letter-spacing: -0.03em;
}
// .top-bar-logo span { color: var(--teal); }
.draft-badge {
  background: rgba(201,123,26,0.2); color: var(--gold);
  padding: 5px 14px; border-radius: 50px; font-size: 12px;
  font-weight: 600; display: flex; align-items: center; gap: 6px;
}
.draft-badge .dot {
  width: 6px; height: 6px; border-radius: 50%;
  background: var(--gold); animation: pulse-dot 2s infinite;
}
@keyframes pulse-dot { 0%,100%{opacity:1} 50%{opacity:0.3} }

/* ─── Progress ─── */
.progress-section { max-width: 880px; margin: 28px auto 0; padding: 0 24px; }
.progress-steps { display: flex; align-items: center; position: relative; }
.progress-step {
  display: flex; flex-direction: column; align-items: center;
  flex: 1; position: relative; z-index: 2; padding: 0 20px;
}
.progress-circle {
  width: 36px; height: 36px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-family: var(--font-primary); font-weight: 700; font-size: 14px;
  transition: var(--transition); border: 2.5px solid var(--gray-300);
  background: var(--white); color: var(--gray-400);
}
.progress-circle.active {
  border-color: var(--teal); background: var(--teal); color: var(--white);
  box-shadow: 0 0 0 4px rgba(37,99,235,0.15);
}
.progress-circle.done { border-color: var(--teal); background: var(--teal); color: var(--white); }
.progress-label {
  margin-top: 8px; font-size: 11px; font-weight: 500;
  color: var(--gray-400); text-align: center; white-space: nowrap;
}
.progress-label.active { color: var(--teal); font-weight: 600; }
.progress-label.done { color: var(--teal); }
.progress-line-bg {
  position: absolute; top: 18px; left: 10%; right: 10%;
  height: 3px; background: var(--gray-200); z-index: 1; border-radius: 2px;
}
.progress-line-fill {
  position: absolute; top: 18px; left: 10%; height: 3px;
  background: var(--teal); z-index: 1; border-radius: 2px;
  transition: width 0.5s cubic-bezier(0.4,0,0.2,1);
}

/* ─── Card ─── */
.de-step-card {
  max-width: 880px;
  margin: 24px auto 0;
  padding: 0 24px;
  width: 100%;
}
.de-card {
  background: var(--white); border-radius: var(--radius);
  box-shadow: var(--shadow-md); border: 1px solid rgba(34,58,94,0.06);
  overflow: visible; width: 100%;
  // max-height: min(980px, calc(100dvh - 220px));
  display: flex; flex-direction: column;
  min-height: 0;
}
.de-card-header { padding: 28px 32px 20px; border-bottom: 1px solid var(--gray-100); }
.de-card-header h2 { font-size: 22px; color: var(--navy); margin-bottom: 4px; }
.de-card-header p { font-size: 14px; color: var(--gray-500); line-height: 1.5; }
.de-card-body {
  padding: 28px 32px 32px;
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: visible;
  -webkit-overflow-scrolling: touch;
}

/* ─── Form ─── */
.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; overflow: visible;  }
.form-grid .full-width { grid-column: 1 / -1; }
.location-row { grid-column: 1 / -1; display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr) minmax(0, 1.1fr); gap: 20px; width: calc(100% - 12px); margin-left: 12px; box-sizing: border-box; } /* spans both form-grid columns; 12px matches .field-group margin so it aligns with Country */
.location-row .field-group { width: 100%; min-width: 0; margin-left: 0; }
.location-row .field-input, .location-row .field-select { width: 100%; min-width: 0; box-sizing: border-box; }
.field-group {
  display: flex; flex-direction: column; gap: 6px;
  position: relative;
  overflow: visible;
  min-width: 0;
}
.field-label { font-size: 13px; font-weight: 600; color: var(--navy); display: flex; align-items: center; gap: 4px; }
.field-label .req { color: var(--red); font-size: 14px; }
.field-input, .field-select, .field-textarea {
  padding: 11px 14px; border: 1.5px solid var(--gray-200);
  border-radius: var(--radius-sm); font-family: var(--font-secondary);
  font-size: 14px; color: var(--navy); background: var(--white);
  transition: var(--transition); outline: none; width: 100%;
  box-sizing: border-box; min-width: 0;
}
.field-input:focus, .field-select:focus, .field-textarea:focus {
  border-color: var(--teal); box-shadow: 0 0 0 3px rgba(37,99,235,0.1);
}
.field-input.error, .field-select.error {
  border-color: var(--red); box-shadow: 0 0 0 3px rgba(220,38,38,0.08);
}
.field-input:disabled, .field-select:disabled {
  background: #f3f4f6; color: #9ca3af; cursor: not-allowed; opacity: 0.6; border-color: #e5e7eb;
}
.field-error { font-size: 12px; color: var(--red); font-weight: 500; }
.field-textarea { resize: vertical; min-height: 80px; }
.field-select {
  cursor: pointer; appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg width='12' height='8' viewBox='0 0 12 8' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1.5L6 6.5L11 1.5' stroke='%2364748B' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
  background-repeat: no-repeat; background-position: right 14px center;
}

/* ─── Buttons ─── */
.btn {
  padding: 12px 28px; border-radius: 50px; font-family: var(--font-secondary);
  font-size: 14px; font-weight: 600; cursor: pointer; border: none;
  transition: var(--transition); display: inline-flex; align-items: center; gap: 8px;
}
.btn-primary { background: var(--teal); color: var(--white); }
.btn-primary:hover { background: #1d4ed8; transform: translateY(-1px); box-shadow: var(--shadow-md); }
.btn-primary:disabled { opacity: 0.5; cursor: not-allowed; transform: none; box-shadow: none; }
.btn-secondary { background: var(--gray-100); color: var(--navy); }
.btn-secondary:hover { background: var(--gray-200); }
.btn-outline { background: transparent; border: 1.5px solid var(--gray-200); color: var(--navy); }
.btn-outline:hover { border-color: var(--teal); color: var(--teal); }
.btn-gold { background: var(--gold); color: var(--white); }
.btn-gold:hover { background: #b56e16; }
.btn-danger { background: rgba(220,38,38,0.08); color: var(--red); }
.btn-danger:hover { background: rgba(220,38,38,0.15); }
.btn-sm { padding: 8px 18px; font-size: 13px; }
.btn-xs { padding: 5px 12px; font-size: 12px; border-radius: 8px; }
.btn-row {
  display: flex; justify-content: space-between; align-items: center;
  padding-top: 24px; border-top: 1px solid var(--gray-100); margin-top: 28px;
}

/* ─── Success ─── */
.success-banner {
  display: flex; align-items: center; gap: 8px;
  color: var(--green); font-weight: 600; font-size: 14px;
  padding: 10px 16px; background: rgba(22,163,74,0.08); border-radius: var(--radius-sm);
}

/* ─── File Upload ─── */
.upload-zone {
  border: 2px dashed var(--gray-300); border-radius: var(--radius-sm);
  padding: 24px; text-align: center; cursor: pointer;
  transition: var(--transition); background: var(--gray-50);
}
.upload-zone:hover { border-color: var(--teal); background: rgba(37,99,235,0.03); }
.upload-zone.has-file { border-color: var(--teal); border-style: solid; background: rgba(37,99,235,0.04); }
.upload-zone.error { border-color: var(--amber) !important; background: rgba(217,119,6,0.04) !important; }
.upload-icon { font-size: 28px; margin-bottom: 8px; }
.upload-text { font-size: 13px; color: var(--gray-500); }
.upload-text strong { color: var(--teal); }
.file-preview {
  display: flex; align-items: center; gap: 12px; padding: 10px;
  background: var(--white); border-radius: var(--radius-xs);
  margin-top: 10px; border: 1px solid var(--gray-200);
}
.file-icon { font-size: 24px; }
.file-info { flex: 1; }
.file-name { font-size: 13px; font-weight: 600; color: var(--navy); }
.file-size { font-size: 11px; color: var(--gray-400); }
.file-remove { background: none; border: none; color: var(--gray-400); cursor: pointer; font-size: 16px; padding: 4px; }
.file-remove:hover { color: var(--red); }

/* ─── MultiSelect ─── */
.ms-wrapper { position: relative; }
.ms-trigger {
  display: flex; flex-wrap: wrap; gap: 6px; padding: 8px 12px;
  border: 1.5px solid var(--gray-200); border-radius: var(--radius-sm);
  min-height: 44px; align-items: center; cursor: pointer;
  transition: var(--transition); background: var(--white);
}
.ms-trigger:hover { border-color: var(--gray-300); }
.ms-trigger.open { border-color: var(--teal); box-shadow: 0 0 0 3px rgba(37,99,235,0.1); }
.ms-trigger.error { border-color: var(--red); box-shadow: 0 0 0 3px rgba(220,38,38,0.08); }
.ms-placeholder { font-size: 13px; color: var(--gray-400); }
.ms-tag {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 3px 10px; background: rgba(37,99,235,0.1);
  color: var(--teal); border-radius: 6px; font-size: 12px; font-weight: 600;
}
.ms-tag button {
  background: none; border: none; color: var(--teal);
  cursor: pointer; font-size: 14px; line-height: 1; padding: 0 2px;
}
.ms-tag button:hover { color: var(--red); }
.ms-overflow {
  font-size: 11px; font-weight: 600; color: var(--teal);
  background: rgba(37,99,235,0.08); padding: 3px 8px; border-radius: 50px;
}
.ms-dropdown {
  background: var(--white); border: 1.5px solid var(--gray-200);
  border-radius: var(--radius-sm); box-shadow: var(--shadow-lg);
  z-index: 9999; max-height: 260px; overflow: hidden;
  display: flex; flex-direction: column;
}
.ms-search {
  padding: 10px 12px; border: none; border-bottom: 1px solid var(--gray-100);
  font-family: var(--font-secondary); font-size: 13px; outline: none;
  background: var(--gray-50); flex-shrink: 0;
}
.ms-list { overflow-y: auto; flex: 1; padding: 4px 0; }
.ms-option {
  padding: 8px 14px; font-size: 13px; cursor: pointer;
  display: flex; align-items: center; gap: 10px; transition: background 0.15s;
}
.ms-option:hover { background: var(--gray-50); }
.ms-check {
  width: 18px; height: 18px; border-radius: 4px;
  border: 1.5px solid var(--gray-300); display: flex;
  align-items: center; justify-content: center;
  flex-shrink: 0; transition: var(--transition); font-size: 11px;
}
.ms-check.on { background: var(--teal); border-color: var(--teal); color: var(--white); }
.ms-empty { padding: 16px; text-align: center; font-size: 13px; color: var(--gray-400); }

/* ─── License Sections ─── */
.license-section {
  margin-top: 24px; padding: 20px; background: var(--gray-50);
  border-radius: var(--radius-sm); border: 1px solid var(--gray-200); overflow: visible;
}
.license-section-header { display: flex; align-items: center; gap: 10px; margin-bottom: 4px; }
.license-section-header h4 { font-size: 15px; }
.ls-icon {
  width: 30px; height: 30px; border-radius: 8px;
  display: flex; align-items: center; justify-content: center;
  font-size: 16px; flex-shrink: 0;
}
.ls-icon.state { background: rgba(37,99,235,0.1); }
.ls-icon.intl { background: rgba(201,123,26,0.1); }
.ls-desc { font-size: 13px; color: var(--gray-500); margin-bottom: 14px; line-height: 1.5; }
.selected-licenses-grid { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.sel-license-card {
  padding: 8px 14px; background: var(--white);
  border: 1px solid var(--gray-200); border-radius: var(--radius-xs);
  font-size: 13px; font-weight: 500; display: flex; align-items: center; gap: 8px;
}
.sel-license-card .sl-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--teal); }

/* ─── Availability ─── */
.avail-day {
  background: var(--gray-50); border-radius: var(--radius-sm);
  padding: 16px; margin-bottom: 12px; border: 1px solid var(--gray-100);
}
.avail-day-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
.avail-day-name { font-family: var(--font-primary); font-weight: 600; font-size: 14px; }
.avail-toggle {
  position: relative; width: 40px; height: 22px;
  background: var(--gray-300); border-radius: 11px;
  cursor: pointer; border: none; transition: var(--transition);
}
.avail-toggle.on { background: var(--teal); }
.avail-toggle::after {
  content: ''; position: absolute; top: 2px; left: 2px;
  width: 18px; height: 18px; background: var(--white);
  border-radius: 50%; transition: var(--transition);
}
.avail-toggle.on::after { left: 20px; }
.time-block { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
.time-input {
  padding: 8px 12px; border: 1.5px solid var(--gray-200);
  border-radius: var(--radius-xs); font-family: var(--font-secondary);
  font-size: 13px; outline: none; transition: var(--transition); width: 120px;
}
.time-input:focus { border-color: var(--teal); box-shadow: 0 0 0 3px rgba(37,99,235,0.1); }
.time-sep { color: var(--gray-400); font-weight: 600; font-size: 13px; }

/* ─── Status ─── */
.status-dashboard { max-width: 700px; margin: 0 auto; }
.status-pipeline { display: flex; align-items: center; margin: 24px 0; position: relative; }
.status-node { flex: 1; display: flex; flex-direction: column; align-items: center; position: relative; z-index: 2; }
.status-dot {
  width: 44px; height: 44px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-size: 18px; border: 2.5px solid var(--gray-300);
  background: var(--white); transition: var(--transition);
}
.status-dot.reached { border-color: var(--teal); background: rgba(37,99,235,0.08); }
.status-dot.current { border-color: var(--teal); background: var(--teal); box-shadow: 0 0 0 4px rgba(37,99,235,0.15); }
.status-dot.current .st-icon { filter: grayscale(1) brightness(10); }
.status-name { margin-top: 8px; font-size: 10px; font-weight: 500; color: var(--gray-400); text-align: center; max-width: 80px; }
.status-name.reached { color: var(--teal); }
.status-name.current { color: var(--teal); font-weight: 700; }
.status-line-bg { position: absolute; top: 22px; left: 10%; right: 10%; height: 3px; background: var(--gray-200); z-index: 1; }
.status-line-fill { position: absolute; top: 22px; left: 10%; height: 3px; background: var(--teal); z-index: 1; transition: width 0.5s ease; }
.status-info-card {
  background: var(--gray-50); border-radius: var(--radius-sm);
  padding: 20px; text-align: center; border: 1px solid var(--gray-200); margin-top: 16px;
}
.status-info-card h3 { font-size: 16px; margin-bottom: 6px; }
.status-info-card p { font-size: 13px; color: var(--gray-500); line-height: 1.6; }
.postal-section {
  margin-top: 20px; padding: 20px; background: rgba(201,123,26,0.06);
  border-radius: var(--radius-sm); border: 1px solid rgba(201,123,26,0.2);
}
.postal-section h4 { color: var(--gold); font-size: 14px; margin-bottom: 8px; }

/* ─── Step Save Banner ─── */
.step-save-banner {
  display: flex; align-items: center; gap: 8px;
  font-size: 12px; font-weight: 600; margin-left: 12px;
}
.step-save-banner.ok { color: var(--green); }
.step-save-banner.err { color: var(--red); }
.step-save-banner.saving { color: var(--gray-500); }


/* ─── Responsive ─── */
@media (max-width: 900px) {
  .de-step-card { padding: 0 16px; }
  .progress-section { padding: 0 16px; }
  .location-row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (max-width: 720px) {
  .form-grid { grid-template-columns: 1fr; }
  .location-row { grid-template-columns: minmax(0, 1fr); }
  .de-card-body { padding: 22px 18px 28px; }
  .de-card-header { padding: 20px 18px 16px; }
  .de-card-header h2 { font-size: 19px; }
  .progress-section { padding: 0 12px; }
  .progress-step { padding: 0 10px; }
  .progress-label { font-size: 10px; }
  .btn { padding: 11px 20px; font-size: 13px; }
}

@media (max-width: 640px) {
  .form-grid { grid-template-columns: 1fr; }
  .top-bar { padding: 12px 16px; flex-wrap: wrap; gap: 8px; }
  .top-bar-logo { font-size: 15px; }
  .de-step-card { padding: 0 10px; }
  .de-card-body { padding: 18px 14px 22px; }
  .de-card-header { padding: 18px 14px 14px; }
  .de-card-header h2 { font-size: 17px; }
  .de-card-header p { font-size: 13px; }
  .de-card { max-height: none; }
  .progress-section { margin-top: 16px; padding: 0 8px; }
  .progress-step { padding: 0 6px; }
  .progress-circle { width: 28px; height: 28px; font-size: 12px; }
  .progress-label { font-size: 8px; white-space: normal; text-align: center; }
  .progress-line-bg { top: 14px; }
  .progress-line-fill { top: 14px; }
  .btn-row { flex-direction: column-reverse; gap: 10px; }
  .btn-row .btn { width: 100%; justify-content: center; }
  .btn-row div { display: flex; flex-direction: column; gap: 8px; width: 100%; }
  .btn-row div .btn { width: 100%; }
  .time-block { flex-wrap: wrap; }
  .time-input { width: 100px; }
  .ms-dropdown { max-height: 220px; }
  .license-section { padding: 14px; }
  .upload-zone { padding: 16px; }
}

@media (max-width: 420px) {
  .progress-label { display: none; }
  .de-card-header h2 { font-size: 16px; }
  .btn { padding: 10px 16px; }
}

@keyframes fadeSlideIn {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}
.animate-in { animation: fadeSlideIn 0.35s ease forwards; }
`;function D(e,t){let[n,r]=(0,p.useState)({top:0,left:0,width:0});return(0,p.useEffect)(()=>{if(!t||!e.current)return;let n=()=>{let t=e.current.getBoundingClientRect();r({top:t.bottom+window.scrollY+4,left:t.left+window.scrollX,width:t.width})};return n(),window.addEventListener(`scroll`,n,!0),window.addEventListener(`resize`,n),()=>{window.removeEventListener(`scroll`,n,!0),window.removeEventListener(`resize`,n)}},[t,e]),n}function O({items:e,selected:t,onChange:n,placeholder:r,searchPlaceholder:i,hasError:a,showFlags:o=!1}){let[s,c]=(0,p.useState)(!1),[u,f]=(0,p.useState)(``),g=(0,p.useRef)(),_=(0,p.useRef)(),v=(0,p.useRef)(),y=(0,p.useRef)(),b=D(_,s);(0,p.useEffect)(()=>{let e=e=>{g.current&&!g.current.contains(e.target)&&v.current&&!v.current.contains(e.target)&&c(!1)};return document.addEventListener(`mousedown`,e),()=>document.removeEventListener(`mousedown`,e)},[]),(0,p.useEffect)(()=>{s&&y.current&&setTimeout(()=>y.current?.focus(),50)},[s]);let x=e=>typeof e==`string`?e:e.name,S=e.filter(e=>x(e).toLowerCase().includes(u.toLowerCase())),C=e=>{let r=x(e);n(t.includes(r)?t.filter(e=>e!==r):[...t,r])},ee=s?(0,m.createPortal)((0,h.jsxs)(`div`,{ref:v,style:{position:`fixed`,top:`${b.top-window.scrollY}px`,left:`${b.left}px`,width:`${b.width}px`,background:`#fff`,border:`1.5px solid #e2e8f0`,borderRadius:12,boxShadow:`0 16px 48px rgba(0,0,0,0.13), 0 4px 12px rgba(0,0,0,0.06)`,zIndex:9999,overflow:`hidden`},children:[(0,h.jsx)(`div`,{style:{padding:`10px 10px 6px`,borderBottom:`1px solid #f1f5f9`},children:(0,h.jsxs)(`div`,{style:{display:`flex`,alignItems:`center`,gap:8,padding:`8px 12px`,background:`#f8fafc`,border:`1.5px solid #e8edf2`,borderRadius:10},children:[(0,h.jsxs)(`svg`,{width:`14`,height:`14`,viewBox:`0 0 24 24`,fill:`none`,stroke:`#94a3b8`,strokeWidth:`2`,style:{flexShrink:0},children:[(0,h.jsx)(`circle`,{cx:`11`,cy:`11`,r:`8`}),(0,h.jsx)(`line`,{x1:`21`,y1:`21`,x2:`16.65`,y2:`16.65`})]}),(0,h.jsx)(`input`,{ref:y,type:`text`,placeholder:i||`Search...`,value:u,onChange:e=>f(e.target.value),onClick:e=>e.stopPropagation(),style:{flex:1,border:`none`,background:`transparent`,fontSize:13,fontFamily:`inherit`,color:`#1e293b`,outline:`none`}}),u&&(0,h.jsx)(`button`,{type:`button`,onClick:()=>f(``),style:{background:`none`,border:`none`,cursor:`pointer`,padding:0,color:`#cbd5e1`,fontSize:14,lineHeight:1},children:`✕`})]})}),(0,h.jsx)(`div`,{style:{maxHeight:280,overflowY:`auto`},children:S.length===0?(0,h.jsx)(`div`,{style:{padding:`18px 16px`,textAlign:`center`,color:`#94a3b8`,fontSize:13},children:`No results found`}):S.map(e=>{let n=x(e),r=typeof e==`string`?d(e):null,i=t.includes(n);return(0,h.jsxs)(`div`,{style:{display:`flex`,alignItems:`center`,gap:10,width:`100%`,padding:`9px 14px`,border:`none`,background:i?`#f0fdf4`:`transparent`,cursor:`pointer`,textAlign:`left`,fontFamily:`inherit`,transition:`background 0.1s`},onMouseDown:t=>{t.preventDefault(),C(e)},onMouseEnter:e=>{i||(e.currentTarget.style.background=`#f8fafc`)},onMouseLeave:e=>{e.currentTarget.style.background=i?`#f0fdf4`:`transparent`},children:[o&&r&&(0,h.jsx)(`img`,{decoding:`async`,src:l(r.code),alt:r.code,style:{width:20,height:15,objectFit:`cover`,borderRadius:2,flexShrink:0}}),(0,h.jsx)(`span`,{style:{fontSize:13,color:`#334155`,flex:1},children:n}),(0,h.jsx)(`div`,{style:{width:16,height:16,border:`1.5px solid #cbd5e1`,borderRadius:3,background:i?`#10b981`:`#fff`,display:`flex`,alignItems:`center`,justifyContent:`center`,flexShrink:0},children:i&&(0,h.jsx)(`span`,{style:{color:`#fff`,fontSize:12,fontWeight:`bold`},children:`✓`})})]},n)})})]}),document.body):null;return(0,h.jsxs)(h.Fragment,{children:[(0,h.jsx)(`div`,{className:`ms-wrapper`,ref:g,children:(0,h.jsx)(`div`,{role:`button`,tabIndex:0,onKeyDown:e=>{e.target===e.currentTarget&&(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),(()=>c(!s))(e))},ref:_,className:`ms-trigger ${s?`open`:``} ${a?`error`:``}`,onClick:()=>c(!s),children:t.length===0?(0,h.jsx)(`span`,{className:`ms-placeholder`,children:r}):(0,h.jsxs)(h.Fragment,{children:[t.slice(0,3).map(t=>(0,h.jsxs)(`span`,{className:`ms-tag`,children:[t,(0,h.jsx)(`button`,{onClick:n=>{n.stopPropagation(),C(e.find(e=>x(e)===t)||t)},children:`×`})]},t)),t.length>3&&(0,h.jsxs)(`span`,{className:`ms-overflow`,children:[`+`,t.length-3,` more`]})]})})}),ee]})}function ae({items:e,value:t,onChange:n,placeholder:r,hasError:i}){let[a,o]=(0,p.useState)(!1),[s,c]=(0,p.useState)(``),l=(0,p.useRef)(),u=(0,p.useRef)(),d=(0,p.useRef)(),f=D(u,a);(0,p.useEffect)(()=>{let e=e=>{l.current&&!l.current.contains(e.target)&&d.current&&!d.current.contains(e.target)&&o(!1)};return document.addEventListener(`mousedown`,e),()=>document.removeEventListener(`mousedown`,e)},[]);let g=e.filter(e=>e.toLowerCase().includes(s.toLowerCase())),_=a?(0,m.createPortal)((0,h.jsxs)(`div`,{ref:d,className:`ms-dropdown animate-in`,style:{position:`absolute`,top:`${f.top}px`,left:`${f.left}px`,width:`${f.width}px`},children:[(0,h.jsx)(`input`,{className:`ms-search`,placeholder:`Search specialty...`,value:s,onChange:e=>c(e.target.value),onClick:e=>e.stopPropagation(),autoFocus:!0}),(0,h.jsx)(`div`,{className:`ms-list`,onWheel:e=>e.stopPropagation(),children:g.length===0?(0,h.jsx)(`div`,{className:`ms-empty`,children:`No results found`}):g.map(e=>(0,h.jsxs)(`div`,{className:`ms-option`,onMouseDown:t=>{t.preventDefault(),n(e),o(!1),c(``)},children:[(0,h.jsx)(`div`,{className:`ms-check ${t===e?`on`:``}`,children:t===e&&`✓`}),(0,h.jsx)(`span`,{children:e})]},e))})]}),document.body):null;return(0,h.jsxs)(h.Fragment,{children:[(0,h.jsx)(`div`,{className:`ms-wrapper`,ref:l,children:(0,h.jsxs)(`div`,{role:`button`,tabIndex:0,onKeyDown:e=>{e.target===e.currentTarget&&(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),(()=>o(!a))(e))},ref:u,className:`field-select ${i?`error`:``}`,style:{cursor:`pointer`,display:`flex`,justifyContent:`space-between`,alignItems:`center`,userSelect:`none`,backgroundImage:`none`},onClick:()=>o(!a),children:[(0,h.jsx)(`span`,{style:{color:t?`var(--navy)`:`var(--gray-400)`},children:t||r||`Select...`}),(0,h.jsx)(`svg`,{width:`12`,height:`8`,viewBox:`0 0 12 8`,fill:`none`,style:{flexShrink:0,transform:a?`rotate(180deg)`:`none`,transition:`transform 0.2s`},children:(0,h.jsx)(`path`,{d:`M1 1.5L6 6.5L11 1.5`,stroke:`#64748B`,strokeWidth:`1.5`,strokeLinecap:`round`,strokeLinejoin:`round`})})]})}),_]})}function oe({file:e,onFile:t,onRemove:n,hasError:r,errorMsg:i,doctorId:a}){let s=(0,p.useRef)(),[l,u]=(0,p.useState)(!1),[d,f]=(0,p.useState)(``),[m,g]=(0,p.useState)(null),[_,v]=(0,p.useState)(null);(0,p.useEffect)(()=>()=>{m&&URL.revokeObjectURL(m)},[]),(0,p.useEffect)(()=>{if(!e?.url||!a){v(null);return}let t=e.url;if(t.startsWith(`http://`)||t.startsWith(`https://`)||t.startsWith(`blob:`)){v(t);return}let n=!1;return v(null),o.get(`/api/doctor/enrollment/${a}/documents/profilePhoto/access-url`).then(e=>{!n&&e.data?.url&&v(e.data.url)}).catch(()=>{n||v(null)}),()=>{n=!0}},[e?.url,a]);let y=async e=>{if(!e)return;let n=[`image/jpeg`,`image/png`,`image/webp`],r=[`.jpg`,`.jpeg`,`.png`,`.webp`],i=e.name.toLowerCase().slice(e.name.lastIndexOf(`.`));if(!n.includes(e.type)||!r.includes(i)){f(`Only JPG, JPEG, PNG, and WebP images are allowed.`);return}f(``),m&&URL.revokeObjectURL(m),g(URL.createObjectURL(e)),u(!0),t({name:e.name,url:null});try{let n=await c(e);t({name:n.name||e.name,url:n.key||n.url})}catch{f(`Upload failed — please remove and try again.`)}finally{u(!1)}},b=m||_,x=!!e?.url,S=r&&!e&&!d;return(0,h.jsxs)(`div`,{className:`field-group`,children:[(0,h.jsxs)(`label`,{className:`field-label`,children:[`Profile Photo `,(0,h.jsx)(`span`,{className:`req`,children:`*`})]}),(0,h.jsxs)(`div`,{style:{display:`flex`,alignItems:`center`,gap:20,padding:`18px 20px`,background:`var(--gray-50)`,borderRadius:`var(--radius-sm)`,border:`1.5px ${S?`solid var(--red)`:x?`solid var(--teal)`:`solid var(--gray-200)`}`,boxShadow:S?`0 0 0 3px rgba(220,38,38,0.08)`:x?`0 0 0 3px rgba(37,99,235,0.08)`:`none`,flexWrap:`wrap`,transition:`border-color 0.2s, box-shadow 0.2s`},children:[(0,h.jsxs)(`div`,{role:`button`,tabIndex:0,onKeyDown:e=>{e.target===e.currentTarget&&(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),(()=>!l&&s.current?.click())(e))},onClick:()=>!l&&s.current?.click(),style:{width:90,height:90,borderRadius:`50%`,flexShrink:0,border:`2.5px ${x?`solid var(--teal)`:S?`dashed var(--red)`:`dashed var(--gray-300)`}`,background:b?`none`:`var(--gray-100)`,cursor:l?`default`:`pointer`,overflow:`hidden`,position:`relative`,display:`flex`,alignItems:`center`,justifyContent:`center`,transition:`border-color 0.2s`},children:[b?(0,h.jsx)(`img`,{decoding:`async`,src:b,alt:`Profile preview`,style:{width:`100%`,height:`100%`,objectFit:`cover`}}):(0,h.jsxs)(`svg`,{width:`40`,height:`40`,viewBox:`0 0 40 40`,fill:`none`,children:[(0,h.jsx)(`circle`,{cx:`20`,cy:`14`,r:`9`,fill:`#CBD5E1`}),(0,h.jsx)(`path`,{d:`M2 40c0-9.941 8.059-18 18-18s18 8.059 18 18`,fill:`#CBD5E1`})]}),l&&(0,h.jsx)(`div`,{style:{position:`absolute`,inset:0,background:`rgba(255,255,255,0.88)`,display:`flex`,alignItems:`center`,justifyContent:`center`},children:(0,h.jsx)(`span`,{style:{fontSize:24},children:`⏳`})})]}),(0,h.jsxs)(`div`,{style:{flex:1,minWidth:160,display:`flex`,flexDirection:`column`,gap:5},children:[(0,h.jsx)(`div`,{style:{fontWeight:600,fontSize:14,color:`var(--navy)`},children:x?`✅ Photo uploaded`:l?`⏳ Uploading…`:e?e.name:`No photo selected`}),(0,h.jsxs)(`div`,{style:{fontSize:12,color:`var(--gray-500)`,lineHeight:1.55},children:[`A professional headshot helps patients identify you.`,(0,h.jsx)(`br`,{}),`Accepted: JPG, PNG, Webp · Max 5 MB`]}),(d||S)&&(0,h.jsx)(`div`,{className:`field-error`,children:d||i||`Profile photo is required`}),(0,h.jsxs)(`div`,{style:{display:`flex`,gap:8,marginTop:4,flexWrap:`wrap`},children:[(0,h.jsx)(`button`,{type:`button`,className:`btn btn-outline btn-xs`,onClick:()=>s.current?.click(),disabled:l,children:e?`Change Photo`:`Choose Photo`}),e&&(0,h.jsx)(`button`,{type:`button`,className:`btn btn-danger btn-xs`,onClick:()=>{g(null),f(``),n()},children:`Remove`})]})]}),(0,h.jsx)(`input`,{ref:s,type:`file`,hidden:!0,accept:`image/jpeg,image/jpg,image/png,image/webp`,onChange:e=>y(e.target.files[0])})]})]})}function k({label:e,file:t,onFile:n,onRemove:r,required:i}){let a=(0,p.useRef)(),[o,s]=(0,p.useState)(!1),[l,u]=(0,p.useState)(``),d=async e=>{if(e){u(``),s(!0),n({name:e.name,url:null});try{let t=await c(e);n({name:t.name||e.name,url:t.key||t.url})}catch{u(`Upload failed — please remove and try again.`)}finally{s(!1)}}},f=e=>{e.preventDefault(),d(e.dataTransfer.files[0])},m=!!t?.url;return(0,h.jsxs)(`div`,{className:`field-group`,children:[(0,h.jsxs)(`div`,{className:`field-label`,children:[e,` `,i&&(0,h.jsx)(`span`,{className:`req`,children:`*`})]}),t?o?(0,h.jsxs)(`div`,{className:`upload-zone has-file`,style:{justifyContent:`center`,flexDirection:`column`,gap:6},children:[(0,h.jsx)(`div`,{style:{fontSize:22},children:`⏳`}),(0,h.jsxs)(`div`,{className:`upload-text`,children:[`Uploading `,(0,h.jsx)(`strong`,{children:t.name}),`…`]})]}):(0,h.jsxs)(`div`,{role:`button`,tabIndex:0,onKeyDown:e=>{e.target===e.currentTarget&&(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),(()=>a.current?.click())(e))},className:`upload-zone has-file ${l?`error`:``}`,onClick:()=>a.current?.click(),onDragOver:e=>e.preventDefault(),onDrop:f,title:`Click to replace`,children:[(0,h.jsxs)(`div`,{className:`file-preview`,children:[(0,h.jsx)(`div`,{className:`file-icon`,children:m?`✅`:`⚠️`}),(0,h.jsxs)(`div`,{className:`file-info`,children:[(0,h.jsx)(`div`,{className:`file-name`,children:t.name}),(0,h.jsx)(`div`,{className:`file-size`,style:{color:m?`var(--green)`:`var(--amber)`,fontWeight:600},children:m?`Uploaded ✓`:l||`Not yet on server — click to retry`})]}),(0,h.jsx)(`button`,{className:`file-remove`,onClick:e=>{e.stopPropagation(),u(``),r()},children:`✕`})]}),(0,h.jsx)(`input`,{ref:a,type:`file`,hidden:!0,accept:`.pdf`,onChange:e=>d(e.target.files[0])})]}):(0,h.jsxs)(`div`,{role:`button`,tabIndex:0,onKeyDown:e=>{e.target===e.currentTarget&&(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),(()=>a.current?.click())(e))},className:`upload-zone`,onClick:()=>a.current?.click(),onDragOver:e=>e.preventDefault(),onDrop:f,children:[(0,h.jsx)(`div`,{className:`upload-icon`,children:`📁`}),(0,h.jsxs)(`div`,{className:`upload-text`,children:[(0,h.jsx)(`strong`,{children:`Click to upload`}),` or drag and drop`]}),(0,h.jsx)(`div`,{className:`upload-text`,style:{fontSize:11,marginTop:4},children:`PDF only, up to 10MB`}),(0,h.jsx)(`input`,{ref:a,type:`file`,hidden:!0,accept:`.pdf`,onChange:e=>d(e.target.files[0])})]})]})}function A({doctorId:e,initialData:t,onComplete:n}){let i=r(),[s,c]=(0,p.useState)(1),[l,d]=(0,p.useState)(!1),f=(0,p.useRef)(null),m=(0,p.useRef)(``),g=(0,p.useRef)(null),[_,v]=(0,p.useState)(`idle`),y=(0,p.useRef)(null),D=(0,p.useRef)(!1),[A,j]=(0,p.useState)({firstName:``,surname:``,countryCode:``,phone:``,email:``,gender:``,dob:``,country:``,state:``,city:``,zip:``,address:``,referralSource:``,referralSourceOther:``}),[se,ce]=(0,p.useState)(null),[M,le]=(0,p.useState)(null);(0,p.useEffect)(()=>{let e=!0;return a(async()=>{let{default:e}=await import(`./country-BNN3QYcJ.js`).then(e=>e.n);return{default:e}},__vite__mapDeps([0,1,2])).then(({default:t})=>{e&&ce(t)}),()=>{e=!1}},[]),(0,p.useEffect)(()=>{if(!A.country||M)return;let e=!0;return a(async()=>{let{default:e}=await import(`./state-BvG7d7uB.js`).then(e=>e.n);return{default:e}},__vite__mapDeps([3,1,2])).then(({default:t})=>{e&&le(t)}),()=>{e=!1}},[A.country,M]);let ue=se?.getAllCountries()||[],de=A.country&&M?M.getStatesOfCountry(A.country):[],fe=de.length>0;(0,p.useEffect)(()=>{!fe&&A.state&&j(e=>({...e,state:``}))},[fe]);let[N,pe]=(0,p.useState)([]),[P,me]=(0,p.useState)({}),[he,ge]=(0,p.useState)(`auto`),[F,I]=(0,p.useState)({npi:``,licenseNum:``,specialty:``,customSpecialty:``,subSpecialization:``,qualification:``,school:``,gradYear:``,experience:``,medicalCouncilName:``,consultationMode:``,consultantFees:``,feeCurrency:`USD`,clinicName:``,clinicAddress:``,aboutDoctor:``,certifications:``}),[L,R]=(0,p.useState)({profilePhoto:null,govId:null,degree:null,medicalLicense:null,malpractice:null}),[z,_e]=(0,p.useState)({}),[B,V]=(0,p.useState)([]),[H,ve]=(0,p.useState)([]),[U,W]=(0,p.useState)(C.reduce((e,t)=>({...e,[t]:{enabled:!1,blocks:[{start:`09:00`,end:`17:00`}]}}),{})),[G,K]=(0,p.useState)(``),[q,ye]=(0,p.useState)(`monthly`),[J,Y]=(0,p.useState)({bankName:``,accountNum:``,swift:``,paypalId:``}),[be,xe]=(0,p.useState)({}),[X,Se]=(0,p.useState)(`pending`),[Ce,we]=(0,p.useState)(!1),[Te,Ee]=(0,p.useState)(``),[De,Oe]=(0,p.useState)(``),Z=A.country===`US`,Q=A.country===`US`||A.country===`CA`?te[A.country]:void 0,ke=ue.filter(e=>e.isoCode!==A.country);`${A.countryCode||``}${A.phone||``}`;let Ae=(e,t)=>{let n=ee(e,t);j(e=>({...e,...n}))},je=e=>{ge(e.code||`auto`),j(t=>({...t,countryCode:e.dialCode||t.countryCode}))},Me=[`Identity`,`Professional`,`Availability`,`Payout`,`Status`],Ne=(0,p.useCallback)(e=>{if(!e)return;j({firstName:e.firstName||``,surname:e.surname||``,countryCode:e.countryCode||``,phone:e.phoneNumber||``,email:e.email||``,gender:e.gender||``,dob:e.dob||``,country:e.country||``,state:e.state||``,city:e.city||``,zip:e.zip||``,address:e.address||``,referralSource:e.referralSource||``,referralSourceOther:e.referralSourceOther||``}),e.countryCode&&ge(w(e.countryCode));let t=e.languagesKnown;pe(Array.isArray(t)?t:typeof t==`string`&&t.trim()?t.split(`,`).map(e=>e.trim()).filter(Boolean):[]);let n=e.specialization||``,r=n&&!x.includes(n);I({npi:e.medicalRegistrationNumber||``,licenseNum:e.medicalLicense||e.medicalRegistrationNumber||``,specialty:r?`Other`:n,customSpecialty:r?n:``,subSpecialization:e.subSpecialization||``,qualification:e.qualification||``,school:e.medicalSchool||``,gradYear:e.registrationYear||``,experience:e.experience?String(e.experience):``,medicalCouncilName:e.medicalCouncilName||``,consultationMode:e.consultationMode||``,consultantFees:e.consultantFees?String(e.consultantFees):``,feeCurrency:e.feeCurrency||`USD`,clinicName:e.clinicName||``,clinicAddress:e.clinicAddress||``,aboutDoctor:e.aboutDoctor||``,certifications:``}),Y({bankName:e.bankName||``,accountNum:e.accountNumber||``,swift:e.ifscCode||``,paypalId:e.paypalId||``}),e.timezone&&K(e.timezone),Array.isArray(e.licensedStates)&&e.licensedStates.length?V(e.licensedStates):e.state&&(e.country===`US`||e.country===`CA`)&&V([e.state]),Array.isArray(e.internationalLicenses)&&e.internationalLicenses.length&&ve(e.internationalLicenses),Array.isArray(e.availability),e.availability&&typeof e.availability==`object`&&W(t=>({...t,...e.availability}));let i=e=>e?{name:decodeURIComponent(String(e).split(`?`)[0].split(`/`).pop()||`document`),url:e}:null;R({profilePhoto:i(e.profilePhoto),govId:i(e.idProof),degree:i(e.degreeFile),medicalLicense:i(e.medicalLicenseFile),malpractice:i(e.malpracticeInsuranceFile)})},[]),Pe=(0,p.useCallback)(()=>{if(!e)return null;let t=localStorage.getItem(`hc_enroll_draft_${e}`);if(!t)return null;try{return JSON.parse(t)}catch{return null}},[e]),Fe=(0,p.useCallback)(e=>{e&&(e.s1&&j(t=>({...t,...e.s1})),e.s2&&I(t=>({...t,...e.s2})),Array.isArray(e.languagesKnown)&&pe(e.languagesKnown),e.availability&&W(t=>({...t,...e.availability})),e.timezone&&K(e.timezone),e.s4&&Y(t=>({...t,...e.s4})),e.payoutFreq&&ye(e.payoutFreq),Array.isArray(e.licensedStates)&&V(e.licensedStates),Array.isArray(e.otherLicenseCountries)&&ve(e.otherLicenseCountries),e.files&&R(t=>{let n={...t};return Object.keys(e.files).forEach(t=>{let r=e.files[t];r&&r.url&&(n[t]=r)}),n}))},[]);(0,p.useEffect)(()=>{let e={"Asia/Calcutta":`Asia/Kolkata`,"Asia/Saigon":`Asia/Ho_Chi_Minh`,"Europe/Kiev":`Europe/Bucharest`,"Asia/Ulaanbaatar":`Asia/Shanghai`},t=t=>{let n=e[t]||t;return T.find(e=>e.startsWith(n))||T.find(e=>e.startsWith(t))||t};try{let e=Intl.DateTimeFormat().resolvedOptions().timeZone;e&&K(n=>n||t(e))}catch{}let n=async(e,t)=>{let n=new AbortController,r=setTimeout(()=>n.abort(),5e3);try{let i=await fetch(e,{signal:n.signal});return clearTimeout(r),i.ok&&t(await i.json())||null}catch{return clearTimeout(r),null}};(async()=>{let e=await n(`https://ipapi.co/json/`,e=>e.timezone)||await n(`https://worldtimeapi.org/api/ip`,e=>e.timezone)||await n(`https://ipwho.is/`,e=>e.timezone);e&&K(n=>n||t(e))})()},[]),(0,p.useEffect)(()=>{let e=Pe();if(t){if(Se([`pending`,`approved`,`rejected`].includes(t.approvalStatus)?t.approvalStatus:`pending`),t.formCompleted){c(5),D.current=!0;return}Ne(t),e&&Fe(e);let n=1;if(e?.step&&e.step>=1&&e.step<=4)n=e.step;else{let e=Number(t.currentStep),r=Number(t.completedSteps);Number.isFinite(e)&&e>=1&&e<=4?n=Math.trunc(e):Number.isFinite(r)&&(n=Math.max(1,Math.min(4,Math.trunc(r)+1)))}c(n)}else e&&(Fe(e),e.step&&e.step>=1&&e.step<=4&&c(e.step));D.current=!0,window.scrollTo(0,0)},[t,Ne,Pe,Fe]);let Ie=()=>{Ne(t),c(1)},Le=(0,p.useCallback)(t=>{if(!e)return;let n=Math.max(1,Math.min(5,Number(t)||1));if(n>=5)return;let r=Math.max(0,Math.min(4,n-1)),i=Math.max(1,Math.min(4,n)),a=`${r}:${i}`;m.current!==a&&(m.current=a,g.current&&clearTimeout(g.current),g.current=setTimeout(()=>{o.patch(`/api/doctor/enrollment/progress`,{doctorId:e,completedSteps:r,currentStep:i}).catch(()=>{})},250))},[e]);(0,p.useEffect)(()=>{D.current&&(Le(s),window.scrollTo(0,0))},[s,Le]),(0,p.useEffect)(()=>()=>{g.current&&clearTimeout(g.current),y.current&&clearTimeout(y.current)},[]);let Re=()=>{let e={};return L.profilePhoto?L.profilePhoto.url||(e.profilePhoto=`Please wait for the photo upload to complete`):e.profilePhoto=`Profile photo is required`,A.firstName.trim()||(e.firstName=`Required`),A.phone.trim()||(e.phone=`Required`),A.email.trim()?/\S+@\S+\.\S+/.test(A.email)||(e.email=`Invalid email`):e.email=`Required`,A.gender||(e.gender=`Required`),A.dob||(e.dob=`Required`),A.country||(e.country=`Required`),A.country===`US`&&!A.state.trim()&&(e.state=`Required for US`),A.zip.trim()||(e.zip=`Required`),N.length===0&&(e.languages=`Required`),!A.referralSource&&X!==`approved`&&(e.referralSource=`Please select how you heard about us.`),me(e),Object.keys(e).length===0},ze=()=>{let e={};Z&&!F.npi.trim()&&(e.npi=`NPI required for US`),!Z&&!F.licenseNum.trim()&&(e.licenseNum=`License number required`),F.specialty||(e.specialty=`Required`),F.specialty===`Other`&&!F.customSpecialty.trim()&&(e.customSpecialty=`Required`),F.qualification||(e.qualification=`Required`),F.school.trim()||(e.school=`Required`);let t=Number(F.gradYear.trim());return F.gradYear.trim()?/^\d{4}$/.test(F.gradYear.trim())?(t<1950||t>new Date().getFullYear())&&(e.gradYear=`Year must be between 1950 and ${new Date().getFullYear()}`):e.gradYear=`Enter a valid 4-digit year`:e.gradYear=`Required`,String(F.experience).trim()||(e.experience=`Required`),L.degree?L.degree.url||(e.degree=`Upload still in progress or failed — please wait or re-upload`):e.degree=`Required`,L.medicalLicense?L.medicalLicense.url||(e.medicalLicense=`Upload still in progress or failed — please wait or re-upload`):e.medicalLicense=`Required`,_e(e),Object.keys(e).length===0},Be=()=>(xe({}),!0),Ve=(0,p.useCallback)(e=>{switch(e){case 1:return{firstName:A.firstName.trim(),surname:A.surname.trim(),email:A.email.trim(),countryCode:A.countryCode.trim(),phoneNumber:A.phone.trim(),gender:A.gender,dob:A.dob,country:A.country,state:B[0]||A.state,city:A.city.trim(),zip:A.zip.trim(),address:A.address.trim(),languagesKnown:N,referralSource:A.referralSource,referralSourceOther:A.referralSource===`others`?A.referralSourceOther.trim():``,profilePhoto:L.profilePhoto?.url||L.profilePhoto?.name||``};case 2:return{specialization:F.specialty===`Other`?F.customSpecialty.trim()||`Other`:F.specialty,subSpecialization:F.subSpecialization.trim(),qualification:F.qualification,experience:F.experience?Number(F.experience):void 0,medicalSchool:F.school.trim(),registrationYear:F.gradYear.trim(),medicalCouncilName:F.medicalCouncilName.trim(),medicalRegistrationNumber:Z?F.npi.trim():F.licenseNum.trim(),medicalLicense:F.licenseNum.trim(),consultationMode:F.consultationMode,clinicName:F.clinicName.trim(),clinicAddress:F.clinicAddress.trim(),aboutDoctor:F.aboutDoctor.trim()||F.certifications.trim(),licensedStates:B,internationalLicenses:H,idProof:L.govId?.url||L.govId?.name||``,degreeFile:L.degree?.url||L.degree?.name||``,medicalLicenseFile:L.medicalLicense?.url||L.medicalLicense?.name||``,malpracticeInsuranceFile:L.malpractice?.url||L.malpractice?.name||``};case 3:return{availability:U,timezone:G};case 4:return{accountHolderName:`${A.firstName} ${A.surname}`.trim(),payoutEmail:A.email.trim(),payoutFrequency:q,bankName:J.bankName.trim(),accountNumber:J.accountNum.trim(),ifscCode:J.swift.trim()||J.iban.trim(),paypalId:J.paypalId.trim()};default:return{}}},[A,F,J,N,B,H,L,U,G,q,Z]),He=(0,p.useCallback)(async t=>{if(!e)return{ok:!1};v(`saving`);try{return await o.patch(`/api/doctor/enrollment/step`,{doctorId:e,step:t,data:Ve(t)}),v(`saved`),{ok:!0}}catch(e){return v(`error`),{ok:!1,error:e}}finally{y.current&&clearTimeout(y.current),y.current=setTimeout(()=>v(`idle`),2500)}},[e,Ve]),Ue=async()=>{Ce||(s===1&&Re()?(await He(1),Ge(),c(2)):s===2&&ze()?(await He(2),Ge(),c(3)):s===3?(await He(3),Ge(),c(4)):s===4&&Be()&&(await He(4),qe()))},We=()=>{s>1&&c(s-1)},Ge=(0,p.useCallback)(()=>{if(!e)return;let t={s1:A,s2:F,languagesKnown:N,availability:U,timezone:G,s4:J,payoutFreq:q,licensedStates:B,otherLicenseCountries:H,files:Object.fromEntries(Object.entries(L).filter(([,e])=>e&&e.url)),step:s};try{localStorage.setItem(`hc_enroll_draft_${e}`,JSON.stringify(t))}catch{}d(!0),f.current&&clearTimeout(f.current),f.current=setTimeout(()=>d(!1),2500)},[A,F,N,U,G,J,q,B,H,L,s,e]),Ke=async()=>{await He(s),Ge()},qe=async()=>{if(!e){Ee(`Doctor session not found. Please sign in again.`);return}we(!0),Ee(``),Oe(``);let t={doctorId:e,firstName:A.firstName.trim(),surname:A.surname.trim(),email:A.email.trim(),countryCode:A.countryCode.trim(),phoneNumber:A.phone.trim(),gender:A.gender,dob:A.dob,country:A.country,state:B[0]||A.state,licensedStates:B,internationalLicenses:H,city:A.city.trim(),zip:A.zip.trim(),address:A.address.trim(),languagesKnown:N,referralSource:A.referralSource,referralSourceOther:A.referralSource===`others`?A.referralSourceOther.trim():``,specialization:F.specialty===`Other`?F.customSpecialty.trim()||`Other`:F.specialty,subSpecialization:F.subSpecialization.trim(),qualification:F.qualification,experience:F.experience?Number(F.experience):void 0,medicalSchool:F.school.trim(),registrationYear:F.gradYear.trim(),medicalCouncilName:F.medicalCouncilName.trim(),medicalRegistrationNumber:Z?F.npi.trim():F.licenseNum.trim(),medicalLicense:F.licenseNum.trim(),consultationMode:F.consultationMode,clinicName:F.clinicName.trim(),clinicAddress:F.clinicAddress.trim(),aboutDoctor:F.aboutDoctor.trim()||F.certifications.trim(),profilePhoto:L.profilePhoto?.url||L.profilePhoto?.name||``,hasProfilePhoto:!!L.profilePhoto?.url,idProof:L.govId?.url||L.govId?.name||``,degreeFile:L.degree?.url||L.degree?.name||``,medicalLicenseFile:L.medicalLicense?.url||L.medicalLicense?.name||``,malpracticeInsuranceFile:L.malpractice?.url||L.malpractice?.name||``,accountHolderName:`${A.firstName} ${A.surname}`.trim(),payoutEmail:A.email.trim(),bankName:J.bankName.trim(),accountNumber:J.accountNum.trim(),ifscCode:J.swift.trim(),paypalId:J.paypalId.trim(),availability:U,timezone:G};try{let r=(await o.post(`/api/doctor/enrollment`,t)).data?.enrollment||null;Se(r?.approvalStatus===`approved`?`approved`:`pending`);try{localStorage.removeItem(`hc_enroll_draft_${e}`)}catch{}c(5),r&&typeof n==`function`&&n(r)}catch(e){Ee(e.response?.data?.message||`Failed to submit enrollment. Please try again.`)}finally{we(!1)}},Je=()=>(0,h.jsxs)(h.Fragment,{children:[(0,h.jsx)(`button`,{type:`button`,className:`btn btn-outline btn-sm`,onClick:Ke,disabled:_===`saving`,children:_===`saving`?`Saving...`:`Save`}),_===`saved`&&(0,h.jsx)(`span`,{className:`step-save-banner ok`,children:`✓ Saved`}),_===`error`&&(0,h.jsx)(`span`,{className:`step-save-banner err`,children:`⚠ Save failed — kept locally`})]}),Ye=()=>(0,h.jsxs)(`div`,{className:`animate-in`,children:[(0,h.jsxs)(`div`,{className:`de-card-header`,children:[(0,h.jsx)(`h2`,{children:`Personal & Contact Details`}),(0,h.jsx)(`p`,{children:`Enter your details exactly as they appear on your official documents.`})]}),(0,h.jsxs)(`div`,{className:`de-card-body`,children:[(0,h.jsx)(oe,{file:L.profilePhoto,onFile:e=>R({...L,profilePhoto:e}),onRemove:()=>R({...L,profilePhoto:null}),hasError:!!P.profilePhoto,errorMsg:P.profilePhoto,doctorId:e}),(0,h.jsx)(`h4`,{style:{fontSize:13,margin:`24px 0 16px`,color:`var(--gray-600)`},children:`Name`}),(0,h.jsxs)(`div`,{className:`form-grid`,children:[(0,h.jsxs)(`div`,{className:`field-group`,children:[(0,h.jsxs)(`label`,{className:`field-label`,children:[`First Name `,(0,h.jsx)(`span`,{className:`req`,children:`*`})]}),(0,h.jsx)(`input`,{className:`field-input ${P.firstName?`error`:``}`,placeholder:`First name`,value:A.firstName,onChange:e=>j({...A,firstName:e.target.value})}),P.firstName&&(0,h.jsx)(`div`,{className:`field-error`,children:P.firstName})]}),(0,h.jsxs)(`div`,{className:`field-group`,children:[(0,h.jsx)(`label`,{className:`field-label`,children:`Last Name`}),(0,h.jsx)(`input`,{className:`field-input`,placeholder:`Last name`,value:A.surname,onChange:e=>j({...A,surname:e.target.value})})]})]}),(0,h.jsx)(`h4`,{style:{fontSize:13,margin:`24px 0 16px`,color:`var(--gray-600)`},children:`Contact`}),(0,h.jsxs)(`div`,{className:`form-grid`,children:[(0,h.jsxs)(`div`,{className:`field-group`,children:[(0,h.jsxs)(`label`,{className:`field-label `,children:[`Mobile Number `,(0,h.jsx)(`span`,{className:`req`,children:`*`})]}),(0,h.jsx)(`div`,{className:`de-phone-input ${P.phone?`error`:``}`,children:(0,h.jsx)(u,{value:A.countryCode+A.phone,onChange:Ae,onCountryChange:je,defaultCountry:he,placeholder:`Mobile number`,showCountryNameInDropdown:!0})}),P.phone&&(0,h.jsx)(`div`,{className:`field-error`,children:P.phone})]}),(0,h.jsxs)(`div`,{className:`field-group`,children:[(0,h.jsxs)(`label`,{className:`field-label`,children:[`Email Address `,(0,h.jsx)(`span`,{className:`req`,children:`*`})]}),(0,h.jsx)(`input`,{className:`field-input`,type:`email`,value:A.email,disabled:!0,readOnly:!0,title:`This is your verified account email and cannot be changed here.`}),(0,h.jsx)(`div`,{style:{fontSize:12,color:`var(--gray-500)`,marginTop:4},children:`🔒 Verified via OTP — this is your login email.`})]}),(0,h.jsxs)(`div`,{className:`field-group`,children:[(0,h.jsxs)(`label`,{className:`field-label`,children:[`Gender `,(0,h.jsx)(`span`,{className:`req`,children:`*`})]}),(0,h.jsxs)(`select`,{className:`field-select ${P.gender?`error`:``}`,value:A.gender,onChange:e=>j({...A,gender:e.target.value}),children:[(0,h.jsx)(`option`,{value:``,children:`Select...`}),re.map(e=>(0,h.jsx)(`option`,{value:e,children:e},e))]}),P.gender&&(0,h.jsx)(`div`,{className:`field-error`,children:P.gender})]}),(0,h.jsxs)(`div`,{className:`field-group`,children:[(0,h.jsxs)(`label`,{className:`field-label`,children:[`Date of Birth `,(0,h.jsx)(`span`,{className:`req`,children:`*`})]}),(0,h.jsx)(b,{value:A.dob,onChange:e=>j({...A,dob:e}),min:`1900-01-01`,max:new Date().toISOString().slice(0,10),placeholder:`Select date of birth`}),P.dob&&(0,h.jsx)(`div`,{className:`field-error`,children:P.dob})]})]}),(0,h.jsx)(`h4`,{style:{fontSize:13,margin:`24px 0 16px`,color:`var(--gray-600)`},children:`Location`}),(0,h.jsxs)(`div`,{className:`form-grid`,children:[(0,h.jsxs)(`div`,{className:`field-group full-width`,children:[(0,h.jsxs)(`label`,{className:`field-label`,children:[`Country `,(0,h.jsx)(`span`,{className:`req`,children:`*`})]}),(0,h.jsxs)(`select`,{className:`field-select ${P.country?`error`:``}`,value:A.country,onChange:e=>{j({...A,country:e.target.value,state:``,city:``}),V([]),ve([])},children:[(0,h.jsx)(`option`,{value:``,children:se?`Select country...`:`Loading countries...`}),ue.map(e=>(0,h.jsx)(`option`,{value:e.isoCode,children:e.name},e.isoCode))]}),P.country&&(0,h.jsx)(`div`,{className:`field-error`,children:P.country}),!fe&&A.country&&(0,h.jsx)(`div`,{style:{fontSize:13,color:`var(--red-500)`,marginTop:6},children:`This country does not have state or city data available.`})]}),(0,h.jsxs)(`div`,{className:`location-row`,children:[fe&&(0,h.jsxs)(`div`,{className:`field-group`,children:[(0,h.jsxs)(`label`,{className:`field-label`,children:[`State / Province`,A.country===`US`&&(0,h.jsx)(`span`,{className:`req`,children:`*`}),!A.country&&(0,h.jsx)(`span`,{style:{fontSize:`12px`,fontWeight:`600`,color:`red`,marginLeft:`auto`},children:`ⓘ Select country first`})]}),(0,h.jsxs)(`select`,{className:`field-select ${P.state?`error`:``}`,value:A.state,disabled:!A.country,onChange:e=>j(t=>({...t,state:e.target.value,city:``})),children:[(0,h.jsx)(`option`,{value:``,children:`Select state`}),de.map(e=>(0,h.jsx)(`option`,{value:e.isoCode,children:e.name},e.isoCode))]}),P.state&&(0,h.jsx)(`div`,{className:`field-error`,children:P.state})]}),!1,(0,h.jsxs)(`div`,{className:`field-group`,children:[(0,h.jsx)(`label`,{className:`field-label`,children:`City`}),(0,h.jsx)(`input`,{className:`field-input`,placeholder:`City`,value:A.city,onChange:e=>j(t=>({...t,city:e.target.value}))})]}),(0,h.jsxs)(`div`,{className:`field-group`,children:[(0,h.jsxs)(`label`,{className:`field-label`,children:[`ZIP / Postal Code `,(0,h.jsx)(`span`,{className:`req`,children:`*`})]}),(0,h.jsx)(`input`,{className:`field-input ${P.zip?`error`:``}`,placeholder:`ZIP or postal code`,value:A.zip,onChange:e=>j({...A,zip:e.target.value})}),P.zip&&(0,h.jsx)(`div`,{className:`field-error`,children:P.zip})]})]}),(0,h.jsxs)(`div`,{className:`field-group full-width`,children:[(0,h.jsx)(`label`,{className:`field-label`,children:`Street Address`}),(0,h.jsx)(`input`,{className:`field-input`,placeholder:`Full street address`,value:A.address,onChange:e=>j({...A,address:e.target.value})})]})]}),(0,h.jsx)(`h4`,{style:{fontSize:13,margin:`24px 0 16px`,color:`var(--gray-600)`},children:`Languages`}),(0,h.jsxs)(`div`,{className:`form-grid`,children:[(0,h.jsxs)(`div`,{className:`field-group`,children:[(0,h.jsxs)(`label`,{className:`field-label`,children:[`Languages Known `,(0,h.jsx)(`span`,{className:`req`,children:`*`})]}),(0,h.jsx)(O,{items:ne,selected:N,onChange:pe,placeholder:`Select languages you speak...`,searchPlaceholder:`Search languages...`,hasError:!!P.languages}),P.languages&&(0,h.jsx)(`div`,{className:`field-error`,children:P.languages})]}),(0,h.jsxs)(`div`,{className:`field-group`,children:[(0,h.jsxs)(`label`,{className:`field-label`,children:[`How did you hear about us? `,(0,h.jsx)(`span`,{className:`req`,children:`*`})]}),(0,h.jsxs)(`select`,{className:`field-select ${P.referralSource?`error`:``}`,value:A.referralSource,onChange:e=>j(t=>({...t,referralSource:e.target.value,referralSourceOther:e.target.value===`others`?t.referralSourceOther:``})),children:[(0,h.jsx)(`option`,{value:``,disabled:!0,children:`Select an option`}),(0,h.jsx)(`option`,{value:`indeed`,children:`Indeed`}),(0,h.jsx)(`option`,{value:`facebook`,children:`Facebook`}),(0,h.jsx)(`option`,{value:`instagram`,children:`Instagram`}),(0,h.jsx)(`option`,{value:`linkedin`,children:`LinkedIn`}),(0,h.jsx)(`option`,{value:`ai`,children:`AI (ChatGPT, Claude, etc.)`}),(0,h.jsx)(`option`,{value:`google`,children:`Google`}),(0,h.jsx)(`option`,{value:`others`,children:`Others`})]}),P.referralSource&&(0,h.jsx)(`div`,{className:`field-error`,children:P.referralSource}),A.referralSource===`others`&&(0,h.jsx)(`input`,{className:`field-input`,style:{marginTop:8},placeholder:`Please specify (optional)`,maxLength:100,value:A.referralSourceOther,onChange:e=>j(t=>({...t,referralSourceOther:e.target.value}))})]})]}),(0,h.jsxs)(`div`,{className:`btn-row`,children:[(0,h.jsx)(`div`,{}),(0,h.jsxs)(`div`,{style:{display:`flex`,gap:10,alignItems:`center`},children:[Je(),(0,h.jsx)(`button`,{className:`btn btn-primary`,onClick:Ue,children:`Continue to Professional Info →`})]})]})]})]}),Xe=()=>(0,h.jsxs)(`div`,{className:`animate-in`,children:[(0,h.jsxs)(`div`,{className:`de-card-header`,children:[(0,h.jsx)(`h2`,{children:`Professional Information`}),(0,h.jsx)(`p`,{children:`Provide your medical credentials, licensing details, and upload required documents.`})]}),(0,h.jsxs)(`div`,{className:`de-card-body`,children:[(0,h.jsx)(`h4`,{style:{fontSize:13,marginBottom:16,color:`var(--gray-600)`},children:`Credentials & Licensing`}),(0,h.jsxs)(`div`,{className:`form-grid`,children:[Z?(0,h.jsxs)(`div`,{className:`field-group`,children:[(0,h.jsxs)(`label`,{className:`field-label`,children:[`NPI Number `,(0,h.jsx)(`span`,{className:`req`,children:`*`})]}),(0,h.jsx)(`input`,{className:`field-input ${z.npi?`error`:``}`,placeholder:`10-digit NPI`,value:F.npi,onChange:e=>I({...F,npi:e.target.value})}),z.npi&&(0,h.jsx)(`div`,{className:`field-error`,children:z.npi})]}):(0,h.jsxs)(`div`,{className:`field-group`,children:[(0,h.jsxs)(`label`,{className:`field-label`,children:[`Medical License Number `,(0,h.jsx)(`span`,{className:`req`,children:`*`})]}),(0,h.jsx)(`input`,{className:`field-input ${z.licenseNum?`error`:``}`,placeholder:`License number`,value:F.licenseNum,onChange:e=>I({...F,licenseNum:e.target.value})}),z.licenseNum&&(0,h.jsx)(`div`,{className:`field-error`,children:z.licenseNum})]}),(0,h.jsxs)(`div`,{className:`field-group`,children:[(0,h.jsx)(`label`,{className:`field-label`,children:`Medical Council Name`}),(0,h.jsx)(`input`,{className:`field-input`,placeholder:`e.g. MCI, GMC, AMA`,value:F.medicalCouncilName,onChange:e=>I({...F,medicalCouncilName:e.target.value})})]}),(0,h.jsxs)(`div`,{className:`field-group`,children:[(0,h.jsxs)(`label`,{className:`field-label`,children:[`Specialty `,(0,h.jsx)(`span`,{className:`req`,children:`*`})]}),(0,h.jsx)(ae,{items:x,value:F.specialty,onChange:e=>I({...F,specialty:e,customSpecialty:e===`Other`?F.customSpecialty:``}),placeholder:`Select specialty...`,hasError:!!z.specialty}),z.specialty&&(0,h.jsx)(`div`,{className:`field-error`,children:z.specialty})]}),F.specialty===`Other`&&(0,h.jsxs)(`div`,{className:`field-group`,children:[(0,h.jsxs)(`label`,{className:`field-label`,children:[`Specify Your Specialty `,(0,h.jsx)(`span`,{className:`req`,children:`*`})]}),(0,h.jsx)(`input`,{className:`field-input ${z.customSpecialty?`error`:``}`,placeholder:`e.g. Sports Medicine, Addiction Psychiatry...`,value:F.customSpecialty,onChange:e=>I({...F,customSpecialty:e.target.value}),autoFocus:!0}),z.customSpecialty&&(0,h.jsx)(`div`,{className:`field-error`,children:z.customSpecialty})]}),(0,h.jsxs)(`div`,{className:`field-group`,children:[(0,h.jsx)(`label`,{className:`field-label`,children:`Sub-Specialization`}),(0,h.jsx)(`input`,{className:`field-input`,placeholder:`e.g. Interventional Cardiology`,value:F.subSpecialization,onChange:e=>I({...F,subSpecialization:e.target.value})})]}),(0,h.jsxs)(`div`,{className:`field-group`,children:[(0,h.jsxs)(`label`,{className:`field-label`,children:[`Qualification `,(0,h.jsx)(`span`,{className:`req`,children:`*`})]}),(0,h.jsxs)(`select`,{className:`field-select ${z.qualification?`error`:``}`,value:F.qualification,onChange:e=>I({...F,qualification:e.target.value}),children:[(0,h.jsx)(`option`,{value:``,children:`Select...`}),S.map(e=>(0,h.jsx)(`option`,{value:e,children:e},e))]}),z.qualification&&(0,h.jsx)(`div`,{className:`field-error`,children:z.qualification})]}),(0,h.jsxs)(`div`,{className:`field-group`,children:[(0,h.jsxs)(`label`,{className:`field-label`,children:[`Years of Experience `,(0,h.jsx)(`span`,{className:`req`,children:`*`})]}),(0,h.jsx)(`input`,{className:`field-input ${z.experience?`error`:``}`,type:`text`,inputMode:`numeric`,pattern:`[0-9]*`,placeholder:`e.g. 10`,value:F.experience,onChange:e=>I({...F,experience:e.target.value.replace(/[^0-9]/g,``)}),onKeyDown:e=>{![`Backspace`,`Delete`,`ArrowLeft`,`ArrowRight`,`ArrowUp`,`ArrowDown`,`Tab`,`Enter`,`Home`,`End`].includes(e.key)&&!/^[0-9]$/.test(e.key)&&e.preventDefault()}}),z.experience&&(0,h.jsx)(`div`,{className:`field-error`,children:z.experience})]})]}),Q&&(0,h.jsxs)(`div`,{className:`license-section animate-in`,children:[(0,h.jsxs)(`div`,{className:`license-section-header`,children:[(0,h.jsx)(`div`,{className:`ls-icon state`,children:`🏛️`}),(0,h.jsxs)(`h4`,{children:[Q.label,` Licensing — `,E(A.country)]})]}),(0,h.jsxs)(`p`,{className:`ls-desc`,children:[`In `,E(A.country),`, doctors require`,` `,Q.label.toLowerCase(),`-level licensing. Select all `,Q.plural.toLowerCase(),` `,`where you are currently licensed to practice medicine.`]}),(0,h.jsxs)(`div`,{className:`field-group`,children:[(0,h.jsxs)(`label`,{className:`field-label`,children:[`Licensed `,Q.plural]}),(0,h.jsx)(O,{items:Q.items,selected:B,onChange:V,placeholder:`Select ${Q.plural.toLowerCase()}...`,searchPlaceholder:`Search ${Q.plural.toLowerCase()}...`})]}),B.length>0&&(0,h.jsx)(`div`,{className:`selected-licenses-grid`,children:B.map(e=>(0,h.jsxs)(`div`,{className:`sel-license-card`,children:[(0,h.jsx)(`div`,{className:`sl-dot`}),e]},e))})]}),(0,h.jsxs)(`div`,{className:`license-section animate-in`,style:{marginTop:Q?16:24},children:[(0,h.jsxs)(`div`,{className:`license-section-header`,children:[(0,h.jsx)(`div`,{className:`ls-icon intl`,children:`🌍`}),(0,h.jsx)(`h4`,{children:`International Medical Licenses`})]}),(0,h.jsxs)(`p`,{className:`ls-desc`,children:[`Do you hold a valid medical license in any other countries besides`,` `,E(A.country)||`your primary country`,`? This helps us determine cross-border telehealth eligibility and widen your patient reach.`]}),(0,h.jsxs)(`div`,{className:`field-group`,children:[(0,h.jsx)(`label`,{className:`field-label`,children:`Other Countries Where You Hold a Medical License`}),(0,h.jsx)(O,{items:ke,selected:H,onChange:ve,placeholder:`Select countries (if applicable)...`,searchPlaceholder:`Search countries...`,showFlags:!0})]}),H.length>0&&(0,h.jsx)(`div`,{className:`selected-licenses-grid`,children:H.map(e=>(0,h.jsxs)(`div`,{className:`sel-license-card`,children:[(0,h.jsx)(`div`,{className:`sl-dot`,style:{background:`var(--gold)`}}),e]},e))})]}),(0,h.jsx)(`h4`,{style:{fontSize:13,margin:`24px 0 16px`,color:`var(--gray-600)`},children:`Education`}),(0,h.jsxs)(`div`,{className:`form-grid`,children:[(0,h.jsxs)(`div`,{className:`field-group`,children:[(0,h.jsxs)(`label`,{className:`field-label`,children:[`Medical School `,(0,h.jsx)(`span`,{className:`req`,children:`*`})]}),(0,h.jsx)(`input`,{className:`field-input ${z.school?`error`:``}`,placeholder:`School name`,value:F.school,onChange:e=>I({...F,school:e.target.value})}),z.school&&(0,h.jsx)(`div`,{className:`field-error`,children:z.school})]}),(0,h.jsxs)(`div`,{className:`field-group`,children:[(0,h.jsxs)(`label`,{className:`field-label`,children:[`Graduation Year `,(0,h.jsx)(`span`,{className:`req`,children:`*`})]}),(0,h.jsx)(`input`,{className:`field-input ${z.gradYear?`error`:``}`,placeholder:`YYYY`,value:F.gradYear,inputMode:`numeric`,pattern:`[0-9]*`,maxLength:4,onChange:e=>I({...F,gradYear:e.target.value.replace(/[^0-9]/g,``)}),onKeyDown:e=>{![`Backspace`,`Delete`,`ArrowLeft`,`ArrowRight`,`Tab`,`Enter`,`Home`,`End`].includes(e.key)&&!/^[0-9]$/.test(e.key)&&e.preventDefault()}}),z.gradYear&&(0,h.jsx)(`div`,{className:`field-error`,children:z.gradYear})]}),(0,h.jsxs)(`div`,{className:`field-group full-width`,children:[(0,h.jsx)(`label`,{className:`field-label`,children:`Additional Certifications`}),(0,h.jsx)(`textarea`,{className:`field-textarea`,placeholder:`Board certifications, fellowships, etc.`,value:F.certifications,onChange:e=>I({...F,certifications:e.target.value})})]})]}),(0,h.jsx)(`h4`,{style:{fontSize:13,margin:`24px 0 16px`,color:`var(--gray-600)`},children:`Consultation & Practice`}),(0,h.jsxs)(`div`,{className:`form-grid`,children:[(0,h.jsxs)(`div`,{className:`field-group`,children:[(0,h.jsx)(`label`,{className:`field-label`,children:`Clinic / Practice Name`}),(0,h.jsx)(`input`,{className:`field-input`,placeholder:`e.g. City Health Clinic`,value:F.clinicName,onChange:e=>I({...F,clinicName:e.target.value})})]}),(0,h.jsxs)(`div`,{className:`field-group`,children:[(0,h.jsx)(`label`,{className:`field-label`,children:`Clinic Address`}),(0,h.jsx)(`input`,{className:`field-input`,placeholder:`Clinic street address`,value:F.clinicAddress,onChange:e=>I({...F,clinicAddress:e.target.value})})]}),(0,h.jsxs)(`div`,{className:`field-group full-width`,children:[(0,h.jsx)(`label`,{className:`field-label`,children:`About You`}),(0,h.jsx)(`textarea`,{className:`field-textarea`,placeholder:`Brief professional bio, areas of focus, patient care philosophy...`,value:F.aboutDoctor,onChange:e=>I({...F,aboutDoctor:e.target.value.replace(/[-+=*^%$#@!~`|\\<>{}[\]]/g,``)})})]})]}),(0,h.jsx)(`h4`,{style:{fontSize:13,margin:`24px 0 16px`,color:`var(--gray-600)`},children:`Required Documents`}),(0,h.jsxs)(`div`,{className:`form-grid`,children:[(0,h.jsx)(k,{label:`Medical Degree Certificate`,required:!0,file:L.degree,onFile:e=>R({...L,degree:e}),onRemove:()=>R({...L,degree:null})}),(0,h.jsx)(k,{label:`Medical License Document`,required:!0,file:L.medicalLicense,onFile:e=>R({...L,medicalLicense:e}),onRemove:()=>R({...L,medicalLicense:null})}),(0,h.jsx)(k,{label:`Government ID / Nationality Proof`,file:L.govId,onFile:e=>R({...L,govId:e}),onRemove:()=>R({...L,govId:null})}),(0,h.jsx)(k,{label:`Malpractice Insurance License`,file:L.malpractice,onFile:e=>R({...L,malpractice:e}),onRemove:()=>R({...L,malpractice:null})})]}),(z.degree||z.medicalLicense)&&(0,h.jsx)(`div`,{className:`field-error`,style:{marginTop:8},children:`Please upload all required documents (Medical Degree & License).`}),(0,h.jsxs)(`div`,{className:`btn-row`,children:[(0,h.jsx)(`button`,{className:`btn btn-secondary`,onClick:We,children:`← Back`}),(0,h.jsxs)(`div`,{style:{display:`flex`,gap:10,alignItems:`center`},children:[Je(),(0,h.jsx)(`button`,{className:`btn btn-primary`,onClick:Ue,children:`Continue →`})]})]})]})]}),Ze=e=>W(t=>({...t,[e]:{...t[e],enabled:!t[e].enabled}})),Qe=(e,t,n,r)=>W(i=>{let a=[...i[e].blocks];return a[t]={...a[t],[n]:r},{...i,[e]:{...i[e],blocks:a}}}),$e=e=>W(t=>({...t,[e]:{...t[e],blocks:[...t[e].blocks,{start:`09:00`,end:`17:00`}]}})),et=(e,t)=>W(n=>{let r=n[e].blocks.filter((e,n)=>n!==t);return{...n,[e]:{...n[e],blocks:r.length?r:[{start:`09:00`,end:`17:00`}]}}}),tt=()=>(0,h.jsxs)(`div`,{className:`animate-in`,children:[(0,h.jsxs)(`div`,{className:`de-card-header`,children:[(0,h.jsx)(`h2`,{children:`Availability Setup`}),(0,h.jsx)(`p`,{children:`Set your weekly schedule. Patients will book based on these time slots.`})]}),(0,h.jsxs)(`div`,{className:`de-card-body`,children:[(0,h.jsxs)(`div`,{className:`field-group`,style:{marginBottom:20},children:[(0,h.jsxs)(`label`,{className:`field-label`,children:[`Timezone `,(0,h.jsx)(`span`,{className:`req`,children:`*`})]}),(0,h.jsxs)(`select`,{className:`field-select`,value:G,onChange:e=>K(e.target.value),children:[(0,h.jsx)(`option`,{value:``,children:`Select timezone...`}),G&&!T.includes(G)&&(0,h.jsxs)(`option`,{value:G,children:[`🌐 `,G,` (auto-detected)`]}),T.map(e=>(0,h.jsx)(`option`,{value:e,children:e},e))]}),G&&(0,h.jsxs)(`div`,{style:{fontSize:11,color:`var(--gray-500)`,marginTop:4},children:[`🌐 Auto-detected: `,(0,h.jsx)(`strong`,{children:G}),` — you can change this if needed.`]})]}),C.map(e=>(0,h.jsxs)(`div`,{className:`avail-day`,children:[(0,h.jsxs)(`div`,{className:`avail-day-header`,children:[(0,h.jsx)(`span`,{className:`avail-day-name`,children:e}),(0,h.jsx)(`button`,{className:`avail-toggle ${U[e].enabled?`on`:``}`,onClick:()=>Ze(e),"aria-label":`Toggle ${e}`})]}),U[e].enabled&&(0,h.jsxs)(`div`,{className:`animate-in`,children:[U[e].blocks.map((t,n)=>(0,h.jsxs)(`div`,{className:`time-block`,children:[(0,h.jsx)(`input`,{type:`time`,className:`time-input`,value:t.start,onChange:t=>Qe(e,n,`start`,t.target.value)}),(0,h.jsx)(`span`,{className:`time-sep`,children:`to`}),(0,h.jsx)(`input`,{type:`time`,className:`time-input`,value:t.end,onChange:t=>Qe(e,n,`end`,t.target.value)}),U[e].blocks.length>1&&(0,h.jsx)(`button`,{className:`btn btn-danger btn-xs`,onClick:()=>et(e,n),children:`✕`})]},n)),(0,h.jsx)(`button`,{className:`btn btn-outline btn-xs`,style:{marginTop:4},onClick:()=>$e(e),children:`+ Add Time Block`})]})]},e)),(0,h.jsxs)(`div`,{className:`btn-row`,children:[(0,h.jsx)(`button`,{className:`btn btn-secondary`,onClick:We,children:`← Back`}),(0,h.jsxs)(`div`,{style:{display:`flex`,gap:10,alignItems:`center`},children:[Je(),(0,h.jsx)(`button`,{className:`btn btn-primary`,onClick:Ue,children:`Continue →`})]})]})]})]}),nt=()=>(0,h.jsxs)(`div`,{className:`animate-in`,children:[(0,h.jsxs)(`div`,{className:`de-card-header`,children:[(0,h.jsx)(`h2`,{children:`Payout Setup`}),(0,h.jsx)(`p`,{children:`Configure how and when you'd like to receive payments.`})]}),(0,h.jsxs)(`div`,{className:`de-card-body`,children:[(0,h.jsx)(`div`,{style:{display:`flex`,gap:10,marginBottom:24},children:[`weekly`,`monthly`].map(e=>(0,h.jsxs)(`button`,{className:`btn ${q===e?`btn-primary`:`btn-outline`} btn-sm`,onClick:()=>ye(e),children:[e.charAt(0).toUpperCase()+e.slice(1),` Payout`]},e))}),(0,h.jsxs)(`div`,{className:`form-grid`,children:[(0,h.jsxs)(`div`,{className:`field-group`,children:[(0,h.jsx)(`label`,{className:`field-label`,children:`Bank Name`}),(0,h.jsx)(`input`,{className:`field-input`,placeholder:`Bank name`,value:J.bankName,onChange:e=>Y({...J,bankName:e.target.value})})]}),(0,h.jsxs)(`div`,{className:`field-group`,children:[(0,h.jsx)(`label`,{className:`field-label`,children:`Account Number`}),(0,h.jsx)(`input`,{className:`field-input`,placeholder:`Account number`,value:J.accountNum,onChange:e=>Y({...J,accountNum:e.target.value})})]}),(0,h.jsxs)(`div`,{className:`field-group`,children:[(0,h.jsx)(`label`,{className:`field-label`,children:`SWIFT / BIC Code`}),(0,h.jsx)(`input`,{className:`field-input`,placeholder:`SWIFT / BIC Code`,value:J.swift,onChange:e=>Y({...J,swift:e.target.value})})]}),(0,h.jsxs)(`div`,{className:`field-group`,children:[(0,h.jsx)(`label`,{className:`field-label`,children:`PayPal ID`}),(0,h.jsx)(`input`,{className:`field-input`,placeholder:`PayPal email or username`,value:J.paypalId,onChange:e=>Y({...J,paypalId:e.target.value})})]})]}),(0,h.jsxs)(`div`,{className:`btn-row`,children:[(0,h.jsx)(`button`,{className:`btn btn-secondary`,onClick:We,children:`← Back`}),(0,h.jsx)(`button`,{className:`btn btn-primary`,onClick:Ue,children:`Submit Application →`})]})]})]}),rt=[{key:`pending`,label:`Awaiting Approval`,icon:`⏳`},{key:`approved`,label:`Approved`,icon:`✅`}],it=rt.findIndex(e=>e.key===X),$=it===-1?0:it,at=X===`rejected`;return(0,h.jsxs)(h.Fragment,{children:[(0,h.jsx)(`style`,{children:ie}),(0,h.jsxs)(`div`,{className:`wizard-root`,children:[(0,h.jsxs)(`div`,{className:`top-bar`,children:[(0,h.jsxs)(`div`,{className:`top-bar-logo`,children:[`Humancare`,(0,h.jsx)(`span`,{children:`Connect`})]}),s<5&&(0,h.jsxs)(`div`,{className:`draft-badge`,style:l?{background:`rgba(37,99,235,0.2)`,color:`#93c5fd`}:{},children:[(0,h.jsx)(`div`,{className:`dot`}),` `,l?`Draft Saved ✓`:`In Progress`]})]}),(0,h.jsx)(`div`,{className:`progress-section`,children:(0,h.jsxs)(`div`,{className:`progress-steps`,children:[(0,h.jsx)(`div`,{className:`progress-line-bg`}),(0,h.jsx)(`div`,{className:`progress-line-fill`,style:{width:`${(s-1)/(Me.length-1)*80}%`}}),Me.map((e,t)=>(0,h.jsxs)(`div`,{className:`progress-step`,children:[(0,h.jsx)(`div`,{className:`progress-circle ${t+1===s?`active`:``} ${t+1<s?`done`:``}`,children:t+1<s?`✓`:t+1}),(0,h.jsx)(`div`,{className:`progress-label ${t+1===s?`active`:``} ${t+1<s?`done`:``}`,children:e})]},e))]})}),(0,h.jsx)(`div`,{className:`de-step-card`,children:(0,h.jsxs)(`div`,{className:`de-card`,children:[s===1&&Ye(),s===2&&Xe(),s===3&&tt(),s===4&&nt(),s===5&&(0,h.jsxs)(`div`,{className:`animate-in`,children:[(0,h.jsxs)(`div`,{className:`de-card-header`,children:[(0,h.jsx)(`h2`,{children:`Registration Status`}),(0,h.jsx)(`p`,{children:`Your application has been submitted and sent to admin for approval.`})]}),(0,h.jsx)(`div`,{className:`de-card-body`,children:(0,h.jsxs)(`div`,{className:`status-dashboard`,children:[(0,h.jsxs)(`div`,{className:`status-pipeline`,children:[(0,h.jsx)(`div`,{className:`status-line-bg`}),(0,h.jsx)(`div`,{className:`status-line-fill`,style:{width:`${$/(rt.length-1)*80}%`}}),rt.map((e,t)=>(0,h.jsxs)(`div`,{className:`status-node`,children:[(0,h.jsx)(`div`,{className:`status-dot ${t<$?`reached`:``} ${t===$?`current`:``}`,children:(0,h.jsx)(`span`,{className:`st-icon`,children:e.icon})}),(0,h.jsx)(`div`,{className:`status-name ${t<$?`reached`:``} ${t===$?`current`:``}`,children:e.label})]},e.key))]}),(0,h.jsxs)(`div`,{className:`status-info-card`,children:[(0,h.jsx)(`h3`,{children:at?`❌ Rejected`:`${rt[$]?.icon} ${rt[$]?.label}`}),(0,h.jsxs)(`p`,{children:[X===`pending`&&`Your request has been sent to admin and is awaiting approval.`,X===`approved`&&`Your application has been approved by admin.`,X===`rejected`&&`Your application was rejected by admin. Please update details and resubmit.`]})]}),(0,h.jsx)(`div`,{style:{marginTop:20,padding:16,background:`var(--gray-50)`,borderRadius:`var(--radius-sm)`,border:`1px dashed var(--gray-300)`},children:(0,h.jsx)(`div`,{style:{fontSize:12,fontWeight:600,color:`var(--gray-500)`},children:`Status updates are managed by admin review.`})}),X===`approved`&&(0,h.jsxs)(`div`,{style:{marginTop:16},children:[(0,h.jsx)(`div`,{className:`success-banner animate-in`,style:{marginBottom:12},children:`✓ Approved by admin — your profile is now live on the platform.`}),(0,h.jsx)(`button`,{className:`btn btn-primary btn-sm`,onClick:()=>i(`/doctor-dashboard`),children:`Go to Dashboard →`})]}),X===`pending`&&(0,h.jsx)(`div`,{style:{marginTop:16,display:`flex`,gap:10,flexWrap:`wrap`},children:(0,h.jsx)(`button`,{className:`btn btn-outline btn-sm`,onClick:Ie,children:`Edit Application`})}),X===`rejected`&&(0,h.jsx)(`div`,{style:{marginTop:16,display:`flex`,gap:10,flexWrap:`wrap`},children:(0,h.jsx)(`button`,{className:`btn btn-primary btn-sm`,onClick:Ie,children:`Edit & Resubmit`})})]})})]})]})})]})]})}export{A as default};