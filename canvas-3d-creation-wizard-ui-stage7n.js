/* TROZAL MOTION · Stage 7N Universal Creation Wizard UI */
(()=>{
 'use strict';
 if(window.__TROZAL_CANVAS3D_7N_UI__)return;window.__TROZAL_CANVAS3D_7N_UI__=true;
 const $=id=>document.getElementById(id);
 function mount(){
  const host=$('trozal3DLeft');if(!host||$('trozal3DCreationWizard')||!window.TROZAL_CANVAS3D_CREATION_WIZARD)return;
  const panel=document.createElement('section');panel.id='trozal3DCreationWizard';
  panel.innerHTML='<h4>UNIVERSAL CREATION WIZARD · 7N</h4><p>One workflow for creatures, characters, robots, vehicles, products, architecture, furniture and props. Builds editable Scene v2 objects, then checks production readiness.</p><label>Describe what to create<textarea id="t7nPrompt" rows="3" placeholder="Example: cinematic dragon, large wings, dark emerald scales, idle breathing"></textarea></label><button id="t7nGenerate" type="button">Generate + Validate Scene</button><div id="t7nStatus" role="status">Uses local procedural/organic builders. No cloud generation or asset upload.</div><div id="t7nReport" aria-live="polite"></div>';
  const style=document.createElement('style');style.id='trozal3DWizard7NStyles';style.textContent='#trozal3DCreationWizard{margin:10px 0;padding:11px;border:1px solid #4caa91;border-radius:9px;background:linear-gradient(145deg,#123b38,#17283d);color:#edfffa}#trozal3DCreationWizard h4{margin:0 0 7px;color:#a9f1d8;font-size:10px;letter-spacing:.07em}#trozal3DCreationWizard p,#t7nStatus,#t7nReport{font-size:9px;line-height:1.5;color:#c8e8df}#trozal3DCreationWizard label{display:block;margin:8px 0;font-size:10px;color:#d7f5eb}#trozal3DCreationWizard textarea{box-sizing:border-box;width:100%;margin-top:4px;padding:7px;background:#0d2428;color:#fff;border:1px solid #397d72;border-radius:6px}#trozal3DCreationWizard button{width:100%;padding:9px;margin:7px 0;border:1px solid #7bd5b7;border-radius:6px;background:linear-gradient(135deg,#a9f1d8,#55b99c);color:#102d2a;font-weight:800;cursor:pointer}#t7nReport .t7n-meter{height:7px;background:#284b4a;border-radius:8px;overflow:hidden;margin:5px 0}#t7nReport .t7n-meter span{display:block;height:100%;background:#75d9b7}#t7nReport ul{padding-left:16px;margin:5px 0}#t7nReport li{margin:3px 0}';
  document.head.appendChild(style);host.insertBefore(panel,host.firstChild);
  $('t7nGenerate').addEventListener('click',()=>{
   const status=$('t7nStatus'),reportBox=$('t7nReport'),button=$('t7nGenerate');button.disabled=true;reportBox.textContent='';
   try{
    const studio=window.TROZAL_CANVAS_3D;if(!studio||typeof studio.getProject!=='function'||typeof studio.applyProject!=='function')throw new Error('Canvas 3D studio is not ready.');
    const result=window.TROZAL_CANVAS3D_CREATION_WIZARD.runWizard({prompt:$('t7nPrompt').value},{ai:window.TROZAL_CANVAS3D_AI_3D,procedural:window.TROZAL_CANVAS3D_PROCEDURAL_ASSETS,organic:window.TROZAL_CANVAS3D_ORGANIC},studio.getProject());
    studio.applyProject(result.project);
    const r=result.report;status.textContent=result.label+' generated · '+result.generatedCount+' parts appended · validation '+r.score+'/100.';
    const title=document.createElement('strong');title.textContent=(r.ready?'PRODUCTION READY':'NEEDS PREPARATION')+' · '+r.score+'/100';
    const meter=document.createElement('div');meter.className='t7n-meter';const fill=document.createElement('span');fill.style.width=r.score+'%';meter.appendChild(fill);
    const summary=document.createElement('p');summary.textContent=r.summary;
    const list=document.createElement('ul');r.checks.filter(c=>!c.passed).forEach(c=>{const li=document.createElement('li');li.textContent=c.label+' — '+c.detail;list.appendChild(li);});
    reportBox.append(title,meter,summary);if(list.children.length){const heading=document.createElement('strong');heading.textContent='Recommended next steps';reportBox.append(heading,list);}
   }catch(error){status.textContent='Wizard failed · '+(error?.message||String(error));}
   finally{button.disabled=false;}
  });
 }
 new MutationObserver(mount).observe(document.documentElement,{childList:true,subtree:true});mount();
})();
