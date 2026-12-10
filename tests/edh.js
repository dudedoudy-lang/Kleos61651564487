exports.mod=async(p,sel)=>{await p.evaluate(s=>{const e=document.querySelector(s);if(!e)throw new Error('no '+s);let d=e;while(d){if(d.tagName==='DETAILS')d.open=true;d=d.parentElement}},sel);await p.waitForTimeout(150);
 await p.evaluate(s=>{const e=document.querySelector(s);const b=e.closest('.ed');if(!b)throw new Error('no .ed around '+s);b.querySelector('[data-edmod]').click()},sel);await p.waitForTimeout(250)};
exports.sv=async p=>{await p.evaluate(()=>document.querySelector('[data-edsave]').click());await p.waitForTimeout(400)};
exports.cx=async p=>{await p.evaluate(()=>document.querySelector('[data-edcancel]').click());await p.waitForTimeout(250)};
