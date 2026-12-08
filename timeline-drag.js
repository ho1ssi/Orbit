/* Dragging changes one occurrence, preserving its duration. */
function timelineDragStartAt(span, anchor, point) {
  const duration=span[1]-span[0];
  if(duration<=0||duration>1440)return null;
  const shifted=span[0]+Math.round((point-anchor)/10)*10;
  return Math.max(300,Math.min(1730,shifted));
}
function moveTimelineTask(snapshot,start){
  const source=snapshot._sourceDate||key(selected),destination=key(selected);
  const list=data[source],index=Array.isArray(list)?list.findIndex(item=>item.id===snapshot.id):-1;
  if(index<0)return false;
  const ev=list[index],span=range(snapshot),duration=span[1]-span[0];
  if(source===destination&&start===span[0])return false;
  const old={...ev},oldSkip=ev.seriesId?data.__repeat?.[ev.seriesId]?.skip:undefined;
  if(source!==destination){
    if(ev.seriesId){
      const rule=data.__repeat?.[ev.seriesId];
      if(rule)rule.skip=[...new Set([...(rule.skip||[]),source])];
      delete ev.seriesId;ev.id=crypto.randomUUID();
    }
    list.splice(index,1);
    const target=dayItems(selected);
    if(!Array.isArray(data[destination]))data[destination]=target;
    target.push(ev);
  }
  ev.start=time(start);ev.end=time(start+duration);
  if(!persist()){
    if(source!==destination){data[destination].splice(data[destination].indexOf(ev),1);list.splice(index,0,ev)}
    if(old.seriesId&&data.__repeat?.[old.seriesId])data.__repeat[old.seriesId].skip=oldSkip;
    for(const name of Object.keys(ev))delete ev[name];Object.assign(ev,old);
    render();return false;
  }
  render();showStatus(`${ev.start}–${ev.end}로 옮겼어요.`);return true;
}
(() => {
  const timeline=$('timeline');
  let drag=null,suppressUntil=0;
  function pointMinute(event){
    const rows=[...timeline.querySelectorAll('.hour')];
    if(!rows.length)return null;
    const first=rows[0].getBoundingClientRect(),last=rows[rows.length-1].getBoundingClientRect();
    const index=Math.max(0,Math.min(23,Math.floor((event.clientY-first.top)/first.height)));
    const cells=rows[index].querySelector('.cells').getBoundingClientRect();
    return {minute:(5+index)*60+Math.max(0,Math.min(60,(event.clientX-cells.left)/cells.width*60)),inside:event.clientX>=cells.left-12&&event.clientX<=cells.right+12&&event.clientY>=first.top&&event.clientY<=last.bottom};
  }
  function clearPreview(){
    timeline.querySelectorAll('.timeline-drag-preview,.timeline-drag-time').forEach(el=>el.remove());
    timeline.querySelectorAll('.timeline-drag-source').forEach(el=>el.classList.remove('timeline-drag-source'));
  }
  function preview(){
    clearPreview();
    const end=drag.start+drag.span[1]-drag.span[0];
    timeline.querySelectorAll('[data-event-id]').forEach(el=>{if(el.dataset.eventId===drag.ev.id)el.classList.add('timeline-drag-source')});
    [...timeline.querySelectorAll('.hour')].forEach((row,index)=>{
      const hour=(5+index)*60,a=Math.max(hour,drag.start),b=Math.min(hour+60,end);
      if(b<=a)return;
      const ghost=document.createElement('div');ghost.className='event timeline-drag-preview';
      ghost.style.left=((a-hour)/60*100)+'%';ghost.style.width=((b-a)/60*100)+'%';ghost.style.background=timelineColor(drag.ev);
      row.querySelector('.cells').append(ghost);
    });
    const title=$('plan-title-label');title.textContent=time(drag.start)+'–'+time(end);title.classList.add('showing-drag-time');
  }
  function finish(commit,event){
    if(!drag)return;
    const active=drag;drag=null;const title=$('plan-title-label');title.textContent='시간표';title.classList.remove('showing-drag-time');
    window.orbitTimelineDragging=false;
    clearPreview();
    timeline.classList.remove('timeline-is-dragging');
    if(timeline.hasPointerCapture?.(active.id))timeline.releasePointerCapture(active.id);
    suppressUntil=performance.now()+500;
    if(commit&&pointMinute(event)?.inside){
      if(active.moved)moveTimelineTask(active.ev,active.start);
      else editTimelineEvent(active.ev);
    }
  }
  timeline.addEventListener('pointerdown',event=>{
    if(drag||!event.isPrimary||event.button!==0)return;
    const target=event.target.closest('.event[data-event-id],.event-name[data-event-id]');
    if(!target)return;
    const ev=timelineItems().find(item=>item.id===target.dataset.eventId),point=pointMinute(event);
    if(!ev||!point||!range(ev))return;
    const span=range(ev);
    if(span[1]-span[0]>1440)return;
    drag={id:event.pointerId,ev,span,start:span[0],anchor:point.minute,x:event.clientX,y:event.clientY,moved:false};
    timeline.setPointerCapture(event.pointerId);
  });
  timeline.addEventListener('pointermove',event=>{
    if(!drag||event.pointerId!==drag.id)return;
    if(!drag.moved&&Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<7)return;
    const point=pointMinute(event);if(!point)return;
    event.preventDefault();drag.moved=true;window.orbitTimelineDragging=true;
    timeline.classList.add('timeline-is-dragging');
    drag.start=timelineDragStartAt(drag.span,drag.anchor,point.minute);preview();
  });
  timeline.addEventListener('pointerup',event=>{if(drag?.id===event.pointerId)finish(true,event)});
  timeline.addEventListener('pointercancel',event=>{if(drag?.id===event.pointerId)finish(false,event)});
  timeline.addEventListener('lostpointercapture',()=>finish(false));
  timeline.addEventListener('click',event=>{if(event.detail>0&&performance.now()<suppressUntil){event.preventDefault();event.stopImmediatePropagation()}},true);
  document.addEventListener('keydown',event=>{if(event.key==='Escape')finish(false)});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')finish(false)});
  window.addEventListener('resize',()=>finish(false));
})();
