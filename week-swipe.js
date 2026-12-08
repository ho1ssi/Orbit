(() => {
  const strip=$('week-days');
  let gesture=null,suppressUntil=0;
  function reset(){
    gesture=null;
    strip.classList.remove('week-swiping');
    strip.style.removeProperty('--week-swipe-offset');
  }
  strip.addEventListener('pointerdown',event=>{
    if(gesture&&gesture.id!==event.pointerId){reset();return}
    if(!isTaskWeek()||!event.isPrimary||event.button!==0)return;
    gesture={id:event.pointerId,x:event.clientX,y:event.clientY,dx:0,locked:false};
  });
  strip.addEventListener('pointermove',event=>{
    if(!gesture||gesture.id!==event.pointerId)return;
    if(!isTaskWeek()){reset();return}
    const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;
    if(!gesture.locked){
      if(Math.max(Math.abs(dx),Math.abs(dy))<12)return;
      if(Math.abs(dx)<Math.abs(dy)*1.25){reset();return}
      gesture.locked=true;
      strip.setPointerCapture(event.pointerId);
      strip.classList.add('week-swiping');
    }
    gesture.dx=dx;
    event.preventDefault();
    strip.style.setProperty('--week-swipe-offset',Math.max(-32,Math.min(32,dx*.25))+'px');
  });
  strip.addEventListener('pointerup',event=>{
    if(!gesture||gesture.id!==event.pointerId)return;
    const active=gesture;
    const dx=event.clientX-active.x;
    const threshold=Math.max(36,Math.min(64,strip.getBoundingClientRect().width*.14));
    reset();
    if(strip.hasPointerCapture?.(event.pointerId))strip.releasePointerCapture(event.pointerId);
    if(!active.locked)return;
    suppressUntil=performance.now()+500;
    if(isTaskWeek()&&Math.abs(dx)>=threshold)moveDay(dx<0?7:-7);
  });
  strip.addEventListener('pointercancel',()=>{if(gesture?.locked)suppressUntil=performance.now()+500;reset()});
  strip.addEventListener('lostpointercapture',reset);
  strip.addEventListener('pointerleave',event=>{if(gesture&&!gesture.locked&&event.pointerType==='mouse')reset()});
  strip.addEventListener('click',event=>{
    if(event.detail>0&&performance.now()<suppressUntil){event.preventDefault();event.stopImmediatePropagation()}
  },true);
  window.addEventListener('resize',reset);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')reset()});
})();
