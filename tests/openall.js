module.exports=()=>{const go=()=>{try{if(typeof S!=="undefined"&&S.spy&&S.tab==="gmt")document.querySelectorAll("#app details.cri:not([open])").forEach(d=>{d.open=true})}catch(e){}};
 const start=()=>{new MutationObserver(go).observe(document.documentElement,{childList:true,subtree:true})};
 if(document.documentElement)start();else document.addEventListener("DOMContentLoaded",start)};
