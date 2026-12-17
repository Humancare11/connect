import{a as e}from"./rolldown-runtime-COnpUsM8.js";import{_ as t,g as n,m as r}from"./vendor-react-DB4Jzlvk.js";import{t as i}from"./api-CvzMHLsy.js";import{t as a}from"./Button-aWbnOgeB.js";import{wt as o}from"./index-DhU7Q3Zo.js";import{t as s}from"./country-BNN3QYcJ.js";import{a as c,n as l}from"./PhoneInputField-CZnymEYC.js";import{n as u,t as d}from"./LocationSelects-ei6OWKVM.js";var f=e(t(),1),p=e(n(),1),m=r(),h=`#c0392b`,g=`#fcedec`,_=`var(--font-secondary)`,v=500,y=`Deleting your account is permanent. Once processed, you will lose access to your appointment history, medical records, and any saved details in your account.`,b=[`Submitting this form sends a deletion request to our support team — it is not instant.`,`We will delete your personal data, except where we are required to retain records (e.g. medical or billing history) to comply with the law.`,`We will email you when your request is received and again once it has been processed.`],x=`button:not([disabled]), textarea:not([disabled]), input:not([disabled]), a[href]`,S=`
.dam-overlay {
  position: fixed;
  inset: 0;
  z-index: 2500;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  padding: 16px;
  background: rgba(11, 4, 67, 0.5);
  font-family: ${_};
  overscroll-behavior: contain;
}
.dam-dialog {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  width: 100%;
  max-width: 520px;
  max-height: 90vh;
  max-height: 90dvh;
  background: #fff;
  border-radius: 20px;
  box-shadow: 0 24px 60px rgba(11, 4, 67, 0.28);
  overflow: hidden;
}
.dam-form {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-height: 0;
  margin: 0;
}
.dam-head {
  flex: none;
  padding: 22px 26px 14px;
}
.dam-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  padding: 0 26px 8px;
}
.dam-foot {
  flex: none;
  padding: 14px 26px 20px;
  border-top: 1px solid #eef1f8;
  background: #fff;
}
.dam-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  flex-wrap: wrap;
}
.dam-done {
  flex: 1 1 auto;
  padding: 22px 26px 24px;
  overflow-y: auto;
  min-height: 0;
  text-align: center;
}
@media (max-width: 480px) {
  .dam-overlay { padding: 10px; }
  .dam-head { padding: 18px 18px 12px; }
  .dam-body { padding: 0 18px 6px; }
  .dam-foot { padding: 12px 18px 16px; }
  .dam-done { padding: 20px 18px 22px; }
  .dam-actions { flex-direction: column-reverse; gap: 8px; }
  .dam-actions > button { width: 100%; }
}
`;function C({onClose:e,onSubmitted:t}){let[n,r]=(0,f.useState)(``),[o,s]=(0,f.useState)(!1),[c,l]=(0,f.useState)(!1),[u,d]=(0,f.useState)(!1),[C,w]=(0,f.useState)(``),T=(0,f.useRef)(null),E=(0,f.useRef)(null),D=(0,f.useRef)(null);(0,f.useEffect)(()=>{let e=document.activeElement,t=document.documentElement,n=document.body,r={htmlOverflow:t.style.overflow,bodyOverflow:n.style.overflow,bodyPaddingRight:n.style.paddingRight},i=window.innerWidth-t.clientWidth;if(t.style.overflow=`hidden`,n.style.overflow=`hidden`,i>0){let e=parseFloat(window.getComputedStyle(n).paddingRight)||0;n.style.paddingRight=`${e+i}px`}return E.current?.focus(),()=>{t.style.overflow=r.htmlOverflow,n.style.overflow=r.bodyOverflow,n.style.paddingRight=r.bodyPaddingRight,e&&typeof e.focus==`function`&&document.contains(e)&&e.focus()}},[]),(0,f.useEffect)(()=>{u&&D.current?.focus()},[u]),(0,f.useEffect)(()=>{let t=t=>{t.key===`Escape`&&!c&&e()};return document.addEventListener(`keydown`,t),()=>document.removeEventListener(`keydown`,t)},[c,e]);let O=()=>{c||e()},k=e=>{if(e.key!==`Tab`)return;let t=T.current?.querySelectorAll(x);if(!t||t.length===0)return;let n=t[0],r=t[t.length-1];e.shiftKey&&document.activeElement===n?(e.preventDefault(),r.focus()):!e.shiftKey&&document.activeElement===r?(e.preventDefault(),n.focus()):T.current.contains(document.activeElement)||(e.preventDefault(),n.focus())},A=async e=>{if(e.preventDefault(),!(!o||c)){l(!0),w(``);try{let e=await i.post(`/api/auth/account-delete-request`,{reason:n.trim()},{authRole:`user`});d(!0),t?.(e.data?.user)}catch(e){let n=e?.response?.status;e?.response?n===400&&/already pending/i.test(e.response.data?.msg||``)?(d(!0),t?.(null,{alreadyPending:!0})):w(e.response.data?.msg||`Unable to submit your request right now. Please try again, or email support@humancareconnect.co.`):w(`We couldn't reach the server. Check your connection and try again.`)}finally{l(!1)}}};return(0,p.createPortal)((0,m.jsxs)(`div`,{className:`dam-overlay`,onMouseDown:e=>{e.target===e.currentTarget&&O()},onKeyDown:k,children:[(0,m.jsx)(`style`,{children:S}),(0,m.jsx)(`div`,{ref:T,className:`dam-dialog`,role:`dialog`,"aria-modal":`true`,"aria-labelledby":`dam-title`,children:u?(0,m.jsxs)(`div`,{className:`dam-done`,children:[(0,m.jsx)(`div`,{style:{width:64,height:64,borderRadius:`50%`,background:`#eaedf9`,margin:`0 auto 16px`,display:`flex`,alignItems:`center`,justifyContent:`center`,fontSize:28},"aria-hidden":`true`,children:`✉️`}),(0,m.jsx)(`h2`,{id:`dam-title`,style:{fontSize:19,fontWeight:800,color:`#0b0443`,margin:`0 0 10px`},children:`Request submitted`}),(0,m.jsx)(`p`,{style:{fontSize:14,color:`#6b7ca3`,lineHeight:1.6,margin:`0 0 8px`},children:`We've received your account deletion request. Our support team will review it and email you once it has been processed.`}),(0,m.jsx)(`p`,{style:{fontSize:13.5,color:`#6b7ca3`,lineHeight:1.6,margin:`0 0 20px`},children:`Your account stays active until then, and you can cancel the request from Profile Settings at any time.`}),(0,m.jsx)(a,{variant:`secondary`,ref:D,type:`button`,onClick:e,children:`Done`})]}):(0,m.jsxs)(`form`,{className:`dam-form`,onSubmit:A,noValidate:!0,children:[(0,m.jsx)(`div`,{className:`dam-head`,children:(0,m.jsx)(`h2`,{id:`dam-title`,style:{fontSize:19,fontWeight:800,color:`#0b0443`,margin:0},children:`Delete your account`})}),(0,m.jsxs)(`div`,{className:`dam-body`,children:[(0,m.jsxs)(`div`,{role:`alert`,style:{display:`flex`,gap:10,background:g,color:h,borderRadius:12,padding:`13px 14px`,fontSize:13.5,lineHeight:1.5,marginBottom:18},children:[(0,m.jsx)(`span`,{"aria-hidden":`true`,children:`⚠️`}),(0,m.jsx)(`span`,{children:y})]}),(0,m.jsx)(`h3`,{style:{fontSize:14,fontWeight:800,color:`#0b0443`,margin:`0 0 8px`},children:`What happens next`}),(0,m.jsx)(`ul`,{style:{margin:`0 0 20px`,paddingLeft:18,color:`#6b7ca3`,fontSize:13,lineHeight:1.55},children:b.map(e=>(0,m.jsx)(`li`,{style:{marginBottom:5},children:e},e))}),(0,m.jsx)(`label`,{htmlFor:`dam-reason`,style:{display:`block`,fontSize:13,fontWeight:800,color:`#0b0443`,marginBottom:8},children:`Reason (optional)`}),(0,m.jsx)(`textarea`,{id:`dam-reason`,ref:E,value:n,onChange:e=>r(e.target.value.slice(0,v)),rows:4,maxLength:v,placeholder:`Let us know why you're leaving — it helps us improve.`,style:{width:`100%`,boxSizing:`border-box`,padding:`12px 14px`,borderRadius:12,border:`1.5px solid rgba(203,213,225,0.9)`,fontFamily:_,fontSize:14,color:`#0b0443`,resize:`vertical`,outline:`none`}}),(0,m.jsxs)(`div`,{style:{textAlign:`right`,fontSize:11.5,color:`#94a3b8`,margin:`4px 0 12px`},children:[n.length,`/`,v]}),(0,m.jsxs)(`label`,{style:{display:`flex`,gap:10,alignItems:`flex-start`,cursor:`pointer`,fontSize:13.5,color:`#0b0443`,lineHeight:1.5,marginBottom:14},children:[(0,m.jsx)(`input`,{type:`checkbox`,checked:o,onChange:e=>s(e.target.checked),style:{width:18,height:18,marginTop:2,accentColor:h,flexShrink:0}}),(0,m.jsx)(`span`,{children:`I understand this action is permanent and I want to request deletion of my account and data.`})]}),C&&(0,m.jsx)(`div`,{role:`alert`,style:{background:g,color:h,borderRadius:10,padding:`10px 12px`,fontSize:13,fontWeight:600,marginBottom:12},children:C}),(0,m.jsxs)(`p`,{style:{textAlign:`center`,fontSize:12.5,color:`#6b7ca3`,margin:`6px 0 8px`},children:[`Prefer email?`,` `,(0,m.jsx)(`a`,{href:`mailto:support@humancareconnect.co?subject=Account%20Deletion%20Request`,style:{color:`#083ab0`,fontWeight:700},children:`support@humancareconnect.co`})]})]}),(0,m.jsx)(`div`,{className:`dam-foot`,children:(0,m.jsxs)(`div`,{className:`dam-actions`,children:[(0,m.jsx)(a,{variant:`secondary`,type:`button`,onClick:O,disabled:c,children:`Keep my account`}),(0,m.jsx)(a,{variant:`danger`,loading:c,type:`submit`,disabled:!o||c,children:c?`Submitting…`:`Submit deletion request`})]})})]})})]}),document.body)}var w=`#c0392b`,T=`#fcedec`,E=`var(--font-secondary)`,D=e=>{if(!e)return``;let t=new Date(e);return Number.isNaN(t.getTime())?``:t.toLocaleDateString(`en-US`,{year:`numeric`,month:`long`,day:`numeric`})};function O(){let{user:e,updateUser:t}=o(),[n,r]=(0,f.useState)(!1),[s,c]=(0,f.useState)(!1),[l,u]=(0,f.useState)(``);if(!e)return null;let d=e.deletionRequestStatus||`none`,p=d===`pending`,h=D(e.deletionRequestedAt),g=(n,{alreadyPending:r}={})=>{t(n?{...e,...n}:{...e,deletionRequestStatus:r?`pending`:e.deletionRequestStatus})},_=async()=>{if(!s){c(!0),u(``);try{let n=await i.post(`/api/auth/account-delete-request/cancel`,null,{authRole:`user`});t({...e,...n.data?.user||{deletionRequestStatus:`none`,deletionRequestedAt:null}})}catch(e){if(!e?.response)u(`We couldn't reach the server. Check your connection and try again.`);else if(e.response.status===400){try{t((await i.get(`/api/auth/me`,{authRole:`user`})).data.user)}catch{}u(e.response.data?.msg||`There is no pending request to cancel.`)}else u(e.response.data?.msg||`Unable to cancel your request right now. Please try again.`)}finally{c(!1)}}};return(0,m.jsxs)(`section`,{"aria-labelledby":`delete-account-heading`,style:{marginTop:`24px`,borderRadius:`22px`,padding:`24px 28px`,boxSizing:`border-box`,background:`rgba(255,255,255,0.60)`,backdropFilter:`blur(20px)`,WebkitBackdropFilter:`blur(20px)`,border:`1px solid ${w}40`,fontFamily:E},children:[(0,m.jsx)(`h2`,{id:`delete-account-heading`,style:{fontSize:`17px`,fontWeight:700,color:w,margin:`0 0 6px`},children:`Delete account`}),(0,m.jsx)(`p`,{style:{fontSize:`13px`,color:`#6b7ca3`,lineHeight:1.55,margin:`0 0 16px`},children:`Request permanent deletion of your account and personal data. Our team reviews every request — it is not instant.`}),p?(0,m.jsxs)(`div`,{role:`status`,style:{background:T,borderRadius:12,padding:`14px 16px`},children:[(0,m.jsxs)(`p`,{style:{fontSize:13.5,fontWeight:700,color:w,margin:`0 0 4px`},children:[`Deletion requested`,h?` on ${h}`:``]}),(0,m.jsx)(`p`,{style:{fontSize:13,color:`#6b7ca3`,lineHeight:1.5,margin:`0 0 12px`},children:`Our team will review your request and email you once it has been processed. Your account stays active until then.`}),(0,m.jsx)(a,{variant:`secondary`,type:`button`,onClick:_,disabled:s,children:s?`Cancelling…`:`Cancel request`})]}):(0,m.jsxs)(m.Fragment,{children:[d===`rejected`&&(0,m.jsx)(`p`,{role:`status`,style:{background:`#eaedf9`,color:`#0b0443`,borderRadius:12,padding:`12px 14px`,fontSize:13,lineHeight:1.5,margin:`0 0 14px`},children:`Your previous deletion request was declined, so your account is unchanged. You can submit a new request if you still want to delete it.`}),(0,m.jsx)(a,{variant:`danger`,type:`button`,onClick:()=>r(!0),children:d===`rejected`?`Request account deletion again`:`Delete my account`})]}),l&&(0,m.jsx)(`p`,{role:`alert`,style:{fontSize:13,fontWeight:600,color:w,margin:`12px 0 0`},children:l}),n&&(0,m.jsx)(C,{onClose:()=>r(!1),onSubmitted:g})]})}function k(e){return e?s.getCountryByCode(e)?.name||e:``}var A={background:`rgba(255,255,255,0.60)`,backdropFilter:`blur(20px)`,WebkitBackdropFilter:`blur(20px)`,border:`1px solid rgba(255,255,255,0.82)`,boxShadow:`0 8px 32px rgba(8,58,176,0.12), 0 2px 8px rgba(8,58,176,0.06), inset 0 1px 0 rgba(255,255,255,0.95)`},j={width:`100%`,boxSizing:`border-box`,padding:`13px 14px 13px 44px`,background:`rgba(255,255,255,0.62)`,backdropFilter:`blur(10px)`,WebkitBackdropFilter:`blur(10px)`,border:`1.5px solid rgba(203,213,225,0.80)`,borderRadius:`13px`,outline:`none`,color:`#0b0443`,fontFamily:`var(--font-secondary)`,fontSize:`14px`,fontWeight:400,transition:`all 0.2s ease`},M={...j,cursor:`pointer`,backgroundImage:`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%236b7ca3' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E")`,backgroundRepeat:`no-repeat`,backgroundPosition:`right 14px center`,paddingRight:`36px`,appearance:`none`,WebkitAppearance:`none`},N=()=>new Date().toISOString().slice(0,10),P=e=>!e||c(e).local===``;function F({label:e,required:t,icon:n,children:r}){return(0,m.jsxs)(`div`,{style:{display:`flex`,flexDirection:`column`,gap:`8px`},children:[(0,m.jsxs)(`label`,{style:{fontSize:`11px`,fontWeight:700,letterSpacing:`0.08em`,textTransform:`uppercase`,color:`#6b7ca3`,fontFamily:`var(--font-secondary)`},children:[e,t&&(0,m.jsx)(`span`,{style:{color:`#3b82f6`,marginLeft:`3px`},children:`*`})]}),(0,m.jsxs)(`div`,{style:{position:`relative`},children:[n&&(0,m.jsx)(`span`,{style:{position:`absolute`,left:`15px`,top:`50%`,transform:`translateY(-50%)`,fontSize:`15px`,pointerEvents:`none`,zIndex:1},children:n}),r]})]})}function I({icon:e,label:t,value:n}){return(0,m.jsxs)(`div`,{style:{display:`flex`,alignItems:`flex-start`,gap:`10px`,padding:`9px 12px`,background:`rgba(255,255,255,0.45)`,backdropFilter:`blur(6px)`,WebkitBackdropFilter:`blur(6px)`,border:`1px solid rgba(255,255,255,0.65)`,borderRadius:`10px`},children:[(0,m.jsx)(`span`,{style:{fontSize:`16px`,flexShrink:0,marginTop:`1px`},children:e}),(0,m.jsxs)(`div`,{children:[(0,m.jsx)(`p`,{style:{fontSize:`10px`,color:`#6b7ca3`,fontWeight:700,letterSpacing:`0.5px`,textTransform:`uppercase`,margin:`0 0 2px`,fontFamily:`var(--font-secondary)`},children:t}),(0,m.jsx)(`p`,{style:{fontSize:`13px`,color:`#0b0443`,margin:0,fontWeight:500},children:n})]})]})}function L(e){if(e==null||e===``)return`—`;let t=Number(e);return Number.isInteger(t)&&t>=0&&t<=99999?String(t).padStart(5,`0`):String(e)}function R(){let{user:e,updateUser:t}=o(),[n,r]=(0,f.useState)(!1),[s,c]=(0,f.useState)(!1),[p,h]=(0,f.useState)(``),[g,_]=(0,f.useState)({name:``,email:``,mobile:``,gender:``,dob:``,country:``,state:``,city:``});(0,f.useEffect)(()=>{e&&_({name:e.name||``,email:e.email||``,mobile:e.mobile||``,gender:e.gender||``,dob:e.dob||``,country:e.country||``,state:e.state||``,city:e.city||``})},[e]);let v=e=>{let{name:t,value:n}=e.target;_(e=>({...e,[t]:n})),c(!1),h(``)},y=()=>{e&&_({name:e.name||``,email:e.email||``,mobile:e.mobile||``,gender:e.gender||``,dob:e.dob||``,country:e.country||``,state:e.state||``,city:e.city||``}),c(!1),h(``)},b=async n=>{n.preventDefault(),r(!0),h(``),c(!1);try{let n=String(e.mobile||``).trim();if(g.mobile.trim()!==n)if(P(g.mobile)){if(n)throw Error(`Mobile number cannot be removed.`)}else{let e=u(g.mobile);if(e)throw Error(e)}let r={...g};P(r.mobile)&&!n&&(r.mobile=``);let a=await i.put(`/api/auth/update-profile`,r);t({...e,...a.data?.user||g}),c(!0),setTimeout(()=>c(!1),3e3)}catch(e){console.error(`Failed to update profile:`,e),h(e?.response?.data?.msg||e?.message||`Failed to update profile. Please try again.`)}finally{r(!1)}},x=()=>{if(!g.dob)return null;let e=Date.now()-new Date(g.dob).getTime();return Math.floor(e/(1e3*60*60*24*365.25))};if(!e)return null;let S=e=>{e.target.style.borderColor=`rgba(59,130,246,0.65)`,e.target.style.background=`rgba(255,255,255,0.88)`,e.target.style.boxShadow=`0 0 0 3px rgba(59,130,246,0.13)`},C=e=>{e.target.style.borderColor=`rgba(203,213,225,0.80)`,e.target.style.background=`rgba(255,255,255,0.62)`,e.target.style.boxShadow=`none`};return(0,m.jsxs)(m.Fragment,{children:[(0,m.jsx)(`style`,{children:`
        
        * { box-sizing: border-box; }
        input::placeholder, textarea::placeholder { color: #94a3b8 !important; }
        select option { background: #fff; color: #0b0443; }
        @keyframes ps-fadein { from { opacity:0; transform:translateY(-6px); } to { opacity:1; transform:translateY(0); } }
        @keyframes ps-spin   { to { transform: rotate(360deg); } }
        .ps-fadein { animation: ps-fadein 0.25s ease; }
        .ps-phone .pif-control { height: 47px; min-height: 47px; border-radius: 13px; background: rgba(255,255,255,0.62); border: 1.5px solid rgba(203,213,225,0.80); }
        .ps-phone .pif-control.is-active { border-color: rgba(59,130,246,0.65); background: rgba(255,255,255,0.88); box-shadow: 0 0 0 3px rgba(59,130,246,0.13); }
        .ps-phone .pif-input { font-family: var(--font-secondary); color: #0b0443; }
        .ps-page { width: 100%; min-width: 0; }
        .ps-form-row > * { min-width: 0; }
        .ps-phone { width: 100%; min-width: 0; }
        .ps-phone .pif-input { min-width: 0; }
        @media (max-width: 760px) {
          .ps-form-row { grid-template-columns: minmax(0, 1fr) !important; }
        }
        @media (max-width: 580px) {
          /* 16px stops iOS Safari zooming in when the field is focused */
          .ps-form-row select,
          .ps-form-row input,
          .ps-phone .pif-input { font-size: 16px !important; }
          .ps-form-row select { height: 47px; text-overflow: ellipsis; }
          .ps-phone .pif-country-trigger { min-width: 64px; padding: 0 8px; }
        }
        @media (max-width: 860px) {
          .ps-body   { grid-template-columns: 1fr !important; }
          .ps-body   { gap: 16px !important; }
          .ps-avatar-card { flex-direction: row !important; flex-wrap: wrap !important; padding: 22px 24px !important; }
          .ps-avatar-card-center { align-items: flex-start !important; text-align: left !important; }
          .ps-avatar-divider { display: none !important; }
          .ps-meta-grid { flex-direction: row !important; flex-wrap: wrap !important; }
          .ps-meta-grid > div { flex: 1 1 150px; min-width: 0; }
          .ps-sticky { position: static !important; }
        }
        @media (max-width: 580px) {
          .ps-page { padding: 0 2px; }
          .ps-body { gap: 14px !important; }
          .ps-avatar-card { padding: 16px 14px !important; gap: 12px !important; }
          .ps-avatar-card-center {
            display: grid !important;
            grid-template-columns: 64px minmax(0, 1fr);
            align-items: center !important;
            column-gap: 12px;
            row-gap: 3px;
            min-width: 0;
            flex: 1 1 100%;
          }
          .ps-avatar-card-center > div:first-child {
            grid-column: 1;
            grid-row: 1 / span 3;
            width: 64px !important;
            height: 64px !important;
            margin: 0 !important;
            border-radius: 18px !important;
          }
          .ps-avatar-card-center > div:first-child > div {
            width: 52px !important;
            height: 52px !important;
            border-radius: 15px !important;
            font-size: 24px !important;
          }
          .ps-avatar-card-center > p,
          .ps-avatar-card-center > span {
            grid-column: 2;
            text-align: left !important;
            overflow-wrap: anywhere;
          }
          .ps-avatar-card-center > h3 { grid-column: 2; grid-row: 1; text-align: left !important; overflow-wrap: anywhere; }
          .ps-avatar-card-center > p { grid-row: 2; }
          .ps-avatar-card-center > span { grid-row: 3; justify-self: start; margin-top: 2px !important; }
          .ps-meta-grid > div { flex-basis: 135px; }
          .ps-meta-grid > div > div { min-width: 0; }
          .ps-meta-grid > div p:last-child { overflow-wrap: anywhere; }
          .ps-form-row { grid-template-columns: 1fr !important; }
          .ps-form-row-half { max-width: 100% !important; }
          .ps-form-body { padding: 20px 18px 24px !important; }
          .ps-card-head { padding: 20px 18px 16px !important; }
          .ps-fadein { margin-left: 18px !important; margin-right: 18px !important; }
          .ps-actions { flex-direction: column-reverse !important; }
          .ps-actions > button { width: 100% !important; justify-content: center !important; }
        }
        @media (max-width: 320px) {
          .ps-page { padding: 0 !important; }
          .ps-avatar-card { padding: 14px 10px !important; }
          .ps-avatar-card-center { grid-template-columns: 52px minmax(0, 1fr); column-gap: 8px; }
          .ps-avatar-card-center > div:first-child { width: 52px !important; height: 52px !important; border-radius: 14px !important; }
          .ps-avatar-card-center > div:first-child > div { width: 42px !important; height: 42px !important; font-size: 20px !important; }
          .ps-meta-grid > div { flex-basis: 100%; }
          .ps-form-body { padding: 16px 12px 20px !important; }
          .ps-card-head { padding: 16px 12px 14px !important; }
          .ps-fadein { margin-left: 12px !important; margin-right: 12px !important; }
        }
      `}),(0,m.jsx)(`div`,{className:`ps-page`,style:{fontFamily:`var(--font-secondary)`,color:`#0b0443`,maxWidth:`980px`,margin:`0 auto`},children:(0,m.jsxs)(`div`,{className:`ps-body`,style:{display:`grid`,gridTemplateColumns:`268px 1fr`,gap:`24px`,alignItems:`start`},children:[(0,m.jsx)(`div`,{className:`ps-sticky`,style:{position:`sticky`,top:`88px`},children:(0,m.jsxs)(`div`,{className:`ps-avatar-card`,style:{...A,borderRadius:`22px`,padding:`32px 24px 26px`,display:`flex`,flexDirection:`column`,alignItems:`center`,gap:`6px`,position:`relative`,overflow:`hidden`},children:[(0,m.jsx)(`div`,{style:{position:`absolute`,top:0,left:0,right:0,height:`3px`,background:`#01164a`,borderRadius:`22px 22px 0 0`}}),(0,m.jsx)(`div`,{style:{position:`absolute`,top:0,left:0,right:0,height:`1px`,background:`linear-gradient(90deg, transparent, rgba(255,255,255,0.95), transparent)`,pointerEvents:`none`}}),(0,m.jsxs)(`div`,{className:`ps-avatar-card-center`,style:{display:`flex`,flexDirection:`column`,alignItems:`center`,gap:`6px`,marginTop:`8px`},children:[(0,m.jsx)(`div`,{style:{width:`84px`,height:`84px`,borderRadius:`22px`,background:`linear-gradient(135deg, rgba(59,130,246,0.18), rgba(8,58,176,0.10))`,backdropFilter:`blur(8px)`,WebkitBackdropFilter:`blur(8px)`,border:`1.5px solid rgba(59,130,246,0.28)`,display:`flex`,alignItems:`center`,justifyContent:`center`,marginBottom:`12px`,boxShadow:`0 4px 20px rgba(59,130,246,0.16)`},children:(0,m.jsx)(`div`,{style:{width:`68px`,height:`68px`,borderRadius:`18px`,background:`rgba(59,130,246,0.14)`,display:`flex`,alignItems:`center`,justifyContent:`center`,fontSize:`28px`,fontWeight:800,color:`#1d4ed8`},children:e?.name?.charAt(0)?.toUpperCase()||`U`})}),(0,m.jsx)(`h3`,{style:{fontFamily:`var(--font-primary)`,fontSize:`15px`,fontWeight:700,color:`#0b0443`,margin:0,textAlign:`center`},children:e?.name}),(0,m.jsx)(`p`,{style:{fontSize:`12px`,color:`#6b7ca3`,margin:0,textAlign:`center`,wordBreak:`break-all`},children:e?.email}),(0,m.jsx)(`span`,{style:{marginTop:`8px`,padding:`3px 14px`,borderRadius:`50px`,background:`rgba(59,130,246,0.10)`,backdropFilter:`blur(6px)`,WebkitBackdropFilter:`blur(6px)`,color:`#1d4ed8`,border:`1px solid rgba(59,130,246,0.24)`,fontSize:`10px`,fontWeight:700,letterSpacing:`1px`,textTransform:`uppercase`},children:`Patient`})]}),(0,m.jsx)(`div`,{className:`ps-avatar-divider`,style:{width:`100%`,height:`1px`,background:`rgba(255,255,255,0.65)`,margin:`14px 0 8px`}}),(0,m.jsxs)(`div`,{className:`ps-meta-grid`,style:{width:`100%`,display:`flex`,flexDirection:`column`,gap:`8px`},children:[(0,m.jsx)(I,{icon:`🆔`,label:`Patient ID`,value:L(e.patientId)}),g.gender&&(0,m.jsx)(I,{icon:`👤`,label:`Gender`,value:g.gender}),x()&&(0,m.jsx)(I,{icon:`🎂`,label:`Age`,value:`${x()} years old`}),g.mobile&&(0,m.jsx)(I,{icon:`📞`,label:`Mobile`,value:g.mobile}),g.country&&(0,m.jsx)(I,{icon:`🌍`,label:`Country`,value:k(g.country)}),g.state&&(0,m.jsx)(I,{icon:`📍`,label:`State / Province`,value:g.state}),g.city&&(0,m.jsx)(I,{icon:`🏙️`,label:`City`,value:g.city})]})]})}),(0,m.jsxs)(`div`,{style:{minWidth:0},children:[(0,m.jsxs)(`div`,{style:{...A,borderRadius:`22px`,overflow:`hidden`,position:`relative`},children:[(0,m.jsx)(`div`,{style:{position:`absolute`,top:0,left:0,right:0,height:`3px`,background:`linear-gradient(90deg, #083ab0, #3b82f6)`}}),(0,m.jsx)(`div`,{style:{position:`absolute`,top:0,left:0,right:0,height:`1px`,background:`linear-gradient(90deg, transparent, rgba(255,255,255,0.95), transparent)`,pointerEvents:`none`,zIndex:1}}),(0,m.jsx)(`div`,{className:`ps-card-head`,style:{padding:`28px 28px 22px`,borderBottom:`1px solid rgba(255,255,255,0.65)`},children:(0,m.jsxs)(`div`,{style:{display:`flex`,alignItems:`center`,gap:`14px`},children:[(0,m.jsx)(`div`,{style:{width:`46px`,height:`46px`,borderRadius:`14px`,background:`linear-gradient(135deg, rgba(59,130,246,0.14), rgba(8,58,176,0.09))`,border:`1px solid rgba(59,130,246,0.22)`,display:`flex`,alignItems:`center`,justifyContent:`center`,color:`#1d4ed8`,flexShrink:0,boxShadow:`0 2px 10px rgba(59,130,246,0.12)`},children:(0,m.jsxs)(`svg`,{width:`20`,height:`20`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,strokeWidth:`1.8`,strokeLinecap:`round`,strokeLinejoin:`round`,children:[(0,m.jsx)(`path`,{d:`M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2`}),(0,m.jsx)(`circle`,{cx:`12`,cy:`7`,r:`4`})]})}),(0,m.jsxs)(`div`,{children:[(0,m.jsx)(`h2`,{style:{fontFamily:`var(--font-primary)`,fontSize:`17px`,fontWeight:700,color:`#0b0443`,margin:`0 0 3px`},children:`Personal Information`}),(0,m.jsx)(`p`,{style:{fontSize:`13px`,color:`#6b7ca3`,margin:0},children:`Update your details below and save`})]})]})}),s&&(0,m.jsx)(`div`,{className:`ps-fadein`,style:{margin:`20px 28px 0`,padding:`13px 18px`,borderRadius:`12px`,background:`rgba(239,246,255,0.92)`,border:`1px solid rgba(147,197,253,0.70)`,color:`#1d4ed8`,fontSize:`13px`,fontWeight:600,backdropFilter:`blur(8px)`},children:`✅ Profile updated successfully!`}),p&&(0,m.jsxs)(`div`,{role:`alert`,className:`ps-fadein`,style:{margin:`20px 28px 0`,padding:`13px 18px`,borderRadius:`12px`,background:`rgba(254,242,242,0.92)`,border:`1px solid rgba(252,165,165,0.70)`,color:`#dc2626`,fontSize:`13px`,fontWeight:600,backdropFilter:`blur(8px)`},children:[`⚠️ `,p]}),(0,m.jsxs)(`form`,{onSubmit:b,className:`ps-form-body`,style:{padding:`26px 28px 28px`,display:`flex`,flexDirection:`column`,gap:`20px`},children:[(0,m.jsxs)(`div`,{className:`ps-form-row`,style:{display:`grid`,gridTemplateColumns:`1fr 1fr`,gap:`18px`},children:[(0,m.jsx)(F,{label:`Full Name`,required:!0,icon:`👤`,children:(0,m.jsx)(`input`,{autoComplete:`name`,style:j,type:`text`,id:`name`,name:`name`,value:g.name,onChange:v,placeholder:`Your full name`,required:!0,onFocus:S,onBlur:C})}),(0,m.jsx)(F,{label:`Email Address`,required:!0,icon:`✉️`,children:(0,m.jsx)(`input`,{autoComplete:`email`,style:j,type:`email`,id:`email`,name:`email`,value:g.email,onChange:v,placeholder:`you@email.com`,required:!0,onFocus:S,onBlur:C})})]}),(0,m.jsxs)(`div`,{className:`ps-form-row`,style:{display:`grid`,gridTemplateColumns:`1fr 1fr`,gap:`18px`},children:[(0,m.jsx)(F,{label:`Mobile Number`,required:!!e.mobile,children:(0,m.jsx)(`div`,{className:`ps-phone`,children:(0,m.jsx)(l,{inputId:`mobile`,inputName:`mobile`,searchInputId:`mobile-country-search`,searchInputName:`mobileCountrySearch`,value:g.mobile,onChange:e=>{_(t=>({...t,mobile:e})),c(!1),h(``)},defaultCountry:`IN`,placeholder:`Mobile number`,required:!!e.mobile,maxLength:15,limitIndianNumber:!0})})}),(0,m.jsx)(F,{label:e.gender?`Gender`:`Gender (optional)`,icon:`⚧`,children:(0,m.jsxs)(`select`,{autoComplete:`sex`,style:M,id:`gender`,name:`gender`,value:g.gender,onChange:v,required:!!e.gender,onFocus:S,onBlur:C,children:[!e.gender&&(0,m.jsx)(`option`,{value:``,children:`Select gender`}),(0,m.jsx)(`option`,{value:`Male`,children:`Male`}),(0,m.jsx)(`option`,{value:`Female`,children:`Female`}),(0,m.jsx)(`option`,{value:`Other`,children:`Other`})]})})]}),(0,m.jsx)(`div`,{className:`ps-form-row`,style:{display:`grid`,gridTemplateColumns:`1fr 1fr`,gap:`18px`},children:(0,m.jsx)(F,{label:e.dob?`Date of Birth`:`Date of Birth (optional)`,icon:`🎂`,children:(0,m.jsx)(`input`,{autoComplete:`bday`,style:j,type:`date`,id:`dob`,name:`dob`,value:g.dob,onChange:v,required:!!e.dob,min:`1900-01-01`,max:N(),onFocus:S,onBlur:C})})}),(0,m.jsx)(d,{country:g.country,state:g.state,city:g.city,onChange:e=>{_(t=>({...t,...e})),c(!1),h(``)},fieldComponent:F,inputStyle:j,selectStyle:M,onFocus:S,onBlur:C}),e.locationSource===`ip`&&(0,m.jsx)(`p`,{style:{fontSize:`12px`,color:`#6b7ca3`,margin:`-8px 0 0`},children:`📍 We estimated your location from your internet connection. Please confirm or correct it.`}),(0,m.jsxs)(`div`,{className:`ps-actions`,style:{display:`flex`,alignItems:`center`,justifyContent:`flex-end`,gap:`12px`,paddingTop:`14px`,marginTop:`4px`,borderTop:`1px solid rgba(255,255,255,0.65)`},children:[(0,m.jsxs)(a,{variant:`secondary`,type:`button`,onClick:y,children:[(0,m.jsxs)(`svg`,{width:`13`,height:`13`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,strokeWidth:`2.5`,strokeLinecap:`round`,strokeLinejoin:`round`,children:[(0,m.jsx)(`polyline`,{points:`1 4 1 10 7 10`}),(0,m.jsx)(`path`,{d:`M3.51 15a9 9 0 1 0 .49-3.5`})]}),`Reset`]}),(0,m.jsx)(a,{variant:`primary`,loading:n,type:`submit`,children:n?`Saving…`:s?`✅ Saved!`:(0,m.jsxs)(m.Fragment,{children:[(0,m.jsxs)(`svg`,{width:`14`,height:`14`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,strokeWidth:`2.5`,strokeLinecap:`round`,strokeLinejoin:`round`,children:[(0,m.jsx)(`path`,{d:`M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z`}),(0,m.jsx)(`polyline`,{points:`17 21 17 13 7 13 7 21`}),(0,m.jsx)(`polyline`,{points:`7 3 7 8 15 8`})]}),`Save Changes`]})})]})]})]}),(0,m.jsx)(O,{})]})]})})]})}export{R as default};