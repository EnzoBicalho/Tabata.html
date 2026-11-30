// Exact Syne ExtraBold (800) glyph outlines, converted from the OFL font.
const viewBox="0 0 1024 1024";
const outlines=["M230,89c81.02-.06,162.04-.12,243.06-.19c12.8-.01,12.8-.01,76.79-.08c30.91-.01,30.91-.01,45.37-.02c10.12,0,20.24-.01,30.35-.03c11.67-.02,23.34-.02,35.01-.02c5.97,0,11.93,0,17.9-.02c5.4-.01,10.81-.01,16.21,0c1.95,0,3.89-.01,5.84-.01C725.51,88.51,747.79,94.1,767,111c.38.33.38.33,2.31,2.02c14.54,13.59,24.93,34.36,25.79,54.31.05,2.74.07,5.48.08,8.22c0,.52,0,.52.02,3.14.02,3.43.03,6.85.04,10.27c0,1.18.01,2.36.01,3.57.02,6.23.04,12.46.05,18.69.01,6.4.04,12.8.08,19.19.03,4.95.03,9.91.04,14.86c0,2.35.01,4.71.03,7.07.2,26.99-4.97,48.85-24.45,68.66-.69.7-1.37,1.4-2.08,2.12-10.16,9.67-23.17,15.12-35.98,20.35-4.19,1.71-8.36,3.45-12.53,5.19-.43.18-.43.18-2.61,1.08-9.14,3.8-18.23,7.73-27.3,11.7-.8.35-1.61.7-2.44,1.06C565.9,415.91,565.9,415.91,527.19,438c-.77.43-1.53.87-2.32,1.31-.71.41-1.41.83-2.14,1.25-.6.35-1.21.71-1.83,1.07-2.58,1.86-4.7,4.09-6.9,6.37c11.64-3.14,23.14-6.53,34.56-10.37.76-.26,1.52-.51,2.3-.78c60.74-20.39,120.01-44.97,179.16-69.5c2.69-1.11,5.37-2.21,8.06-3.32c3.11-1.28,6.21-2.58,9.31-3.9c10.08-4.25,18.76-6.31,29.56-3.31c7.6,3.33,13.33,9.24,16.63,16.81c1.59,4.36,1.84,8.25,1.8,12.86c0,.41,0,.41.01,2.48.01,2.75,0,5.49-.01,8.23c0,1.99.01,3.98.02,5.97.01,5.46,0,10.93-.01,16.39c0,5.89.01,11.78.01,17.68.02,11.54.01,23.08.01,34.63-.01,9.38-.01,18.76-.01,28.15c0,.33,0,.33,0,2.02c0,2.71,0,5.41.01,8.12c0,25.4,0,50.81-.02,76.21-.01,22.55-.01,45.1,0,67.65.02,25.35.02,50.7.01,76.05c0,2.7,0,5.4,0,8.11c0,.33,0,.33,0,2.02c0,10.04,0,20.08.01,30.11.01,11.43,0,22.85-.01,34.28-.01,5.82-.01,11.65,0,17.48.01,5.34,0,10.68-.01,16.01-.01,1.93-.01,3.86,0,5.78.09,25.81-6.87,48.49-24.87,67.62C758.56,923.47,743.4,931.25,727,935c-.72.18-1.43.35-2.17.54-3.72.61-7.38.6-11.13.58-.42,0-.42,0-2.53.01-2.82,0-5.63-.01-8.45-.01-2.03,0-4.06,0-6.09,0-5.59.01-11.19,0-16.78,0-6.12-.01-12.24-.01-18.36-.01-10.54,0-21.07,0-31.61,0-15.09-.01-30.19-.01-45.29-.02-36.3,0-72.6-.01-108.9-.03-81.9-.02-163.79-.04-245.69-.06c0-282.33,0-564.67,0-847ZM512.08,334.54c-3.1,1.47-6.2,2.92-9.31,4.37-77.3,36.37-77.3,36.37-97.77,61.09-.33.99-.66,1.98-1,3c1,1,1,1,4.02,1.21c4.55-.24,8.39-1.18,12.73-2.52.86-.27,1.72-.53,2.61-.81c23.86-7.59,46.31-18.69,68.64-29.88c1.08-.54,2.16-1.08,3.27-1.63c24.09-12.08,47.99-25.63,69.36-42.12.28-.22.28-.22,1.72-1.32c3.75-2.97,6.69-6.17,9.65-9.93-.33-.49-.33-.49-2-3-20.67,0-43.73,12.9-61.92,21.54ZM420,515c0,1.32,0,2.64,0,4c38.63,20.99,86.9,26.3,130,32c.97.13,1.93.27,2.93.4c10.99,1.48,21.93,1.79,33.01,1.85c1.31.01,2.62.02,3.97.03c1.24-.01,2.47-.01,3.74-.01.55-.01.55-.01,3.35-.01c3.04-.26,5.25-.97,8-2.26c0-.99,0-1.98,0-3-4.73-4.16-10.97-6.42-16.82-8.5-.83-.3-1.65-.59-2.5-.9-8.7-3.07-17.54-5.42-26.49-7.6-.43-.1-.43-.1-2.58-.64-25.61-6.28-51.41-10.87-77.55-14.23-.8-.11-1.61-.21-2.44-.32-40.49-5.15-40.49-5.15-56.62-.81Z"];

/** The mark is outside the loading curtain so it can land on the hero. */
export function createPreloaderMark({root,gsap,onProgress}){
 const logo=document.createElement('div');logo.className='preloader-mark';logo.setAttribute('aria-hidden','true');
 // Separate contours prevent the B's inner counters from flashing ahead of the pen.
 const contours=outlines.flatMap(d=>d.match(/M[^M]+/g));
 logo.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+viewBox+'" fill="none" aria-hidden="true"><g data-mark-fill fill="currentColor" opacity="0">'+outlines.map(d=>'<path d="'+d+'"/>').join('')+'</g><g data-mark-strokes fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">'+contours.map(d=>'<path d="'+d+'"/>').join('')+'</g></svg>';
 document.body.append(logo);
 const fill=logo.querySelector('[data-mark-fill]'),strokes=logo.querySelector('[data-mark-strokes]');
 const paths=[...strokes.querySelectorAll('path')],lengths=paths.map(p=>p.getTotalLength()),total=lengths.reduce((a,b)=>a+b,0),drawing={value:0};
 const startedAt=performance.now(),minimumDrawMs=1500,reduced=matchMedia('(prefers-reduced-motion:reduce)');
 let timeline,disposed=false,targetProgress=0,travelMark;
 paths.forEach((p,i)=>{p.style.strokeDasharray=lengths[i];p.style.strokeDashoffset=lengths[i];});
 function paint(){let cursor=drawing.value*total;paths.forEach((p,i)=>{p.style.strokeDashoffset=String(lengths[i]-Math.max(0,Math.min(lengths[i],cursor)));cursor-=lengths[i];});logo.dataset.progress=drawing.value.toFixed(3);onProgress?.(drawing.value);}
 // One ticker follows real readiness, with a short presentation window on cache
 // hits. Progress never outruns the assets and no tween is restarted per asset.
 function updateDrawing(){const cap=reduced.matches?1:Math.min(1,(performance.now()-startedAt)/minimumDrawMs),value=Math.min(targetProgress,cap);if(value===drawing.value)return;drawing.value=value;paint();}
 function setProgress(value){if(disposed||value<=targetProgress)return;targetProgress=Math.min(1,value);updateDrawing();}
 gsap.ticker.add(updateDrawing);
 function prepareText(){
  travelMark=document.querySelector('.lh-mark');
  gsap.set(travelMark,{x:0,y:0,scale:1,transformOrigin:'50% 50%'});
  const box=travelMark.getBoundingClientRect(),from=logo.getBoundingClientRect();
  const scale=from.height/box.height;
  const x=from.left+from.width/2-(box.left+box.width/2),y=from.top+from.height/2-(box.top+box.height/2);
  gsap.set(travelMark,{x,y,scale,autoAlpha:0,force3D:true});
  document.body.classList.add('preloader-text-active');root.dataset.loadState='text';
 }
 function finish(onExit){return new Promise(resolve=>{
  targetProgress=1;updateDrawing();gsap.ticker.remove(updateDrawing);
  const reduce=reduced.matches;
  const remaining=reduce?0:Math.max(0,(startedAt+minimumDrawMs-performance.now())/1000);
  root.dataset.loadState='drawing';
  timeline=gsap.timeline({onComplete:()=>{document.documentElement.dataset.preloaderMarkLanded='true';dispose();resolve();}})
   .to(drawing,{value:1,duration:remaining,ease:'none',onUpdate:paint})
   .to(fill,{opacity:1,duration:reduce?0:.2,ease:'sine.inOut'})
   .to(strokes,{opacity:0,duration:reduce?0:.2,ease:'sine.out'},'<')
   .call(prepareText)
   .to(logo,{autoAlpha:0,duration:reduce?0:.12,ease:'none'})
   .to(document.querySelector('.lh-mark'),{autoAlpha:1,duration:reduce?0:.12,ease:'none'},'<')
   .call(()=>{root.dataset.loadState='departing';onExit();})
   .to(document.querySelector('.lh-mark'),{x:0,y:0,scale:1,duration:reduce?.15:.95,ease:'sine.inOut',force3D:true});
 });}
 function dispose(){if(disposed)return;disposed=true;gsap.ticker.remove(updateDrawing);logo.remove();}
 window.addEventListener('pagehide',()=>{timeline?.kill();dispose();},{once:true});
 paint();return{setProgress,finish,dispose};
}
