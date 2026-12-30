// Fit browser windows, not a particular handset. Use the visual viewport
// only at native scale. A zoomed page must remain pannable by the browser.
export function landscapeFrame(width,height,visual,left,right,screenSpan){
  const base={width,height,left:0};
  if(width<=height||!height||visual?.scale>1.01)return base;
  const current=visual?.width>visual?.height && visual.height>0;
  const visibleWidth=current?Math.ceil(visual.width):width;
  const visibleHeight=current?Math.ceil(visual.height):height;
  // Some iOS browsers lay out the page between the cutout and the toolbar.
  // Only extend into reported insets, never into a sidebar or split window.
  const gap=Math.max(0,screenSpan-width);
  const insets=left+right;
  // When a window is much smaller than the screen, its width is authoritative.
  const allowance=gap>3*insets?0:Math.min(gap,insets);
  const extra=Math.max(allowance,visibleWidth-width);
  const offset=insets?Math.round(allowance*left/insets):0;
  return {width:width+extra,height:visibleHeight,left:offset};
}

// A short line can have a much larger alert badge near a corner.
export function edgeMargin(span,length,badge){
  return Math.min(span/2,Math.max(length,badge)/2+3);
}

// Keep the cutout inside the document on both rotations. WebKit can clip
// negative page coordinates even when it paints beyond the right edge.
export function resetFrameScroll(page,left=0){
  if(page.innerWidth<=page.innerHeight || page.visualViewport?.scale>1.01)return;
  if(Math.abs(page.scrollX-left)>.5)page.scrollTo(left,page.scrollY);
}
// A quarter-turn can lock page scrolling past the first toolbar resize.
// Replace pending checks on each turn so only the latest orientation settles.
export function frameSettler(page,measure){
  let frame,timer;
  return ()=>{
    page.cancelAnimationFrame(frame);
    page.clearTimeout(timer);
    frame=page.requestAnimationFrame(()=>{
      measure();
      frame=page.requestAnimationFrame(measure);
    });
    let remaining=4;
    function check(){
      measure();
      if(--remaining && page.innerWidth>page.innerHeight)timer=page.setTimeout(check,450);
    }
    timer=page.setTimeout(check,450);
  };
}

// Draw the strip beyond the layout viewport without changing the camera used
// for taps, world labels, spawn checks or the editor. Preserve shake and tilt.
export function renderCamera(camera, extraCamera, width, height, left, surfaceWidth){
  if(surfaceWidth===width && !left)return camera;
  const offset=camera.view?.enabled ? camera.view : null;
  extraCamera.copy(camera,false);
  extraCamera.setViewOffset(width,height,(offset?.offsetX??0)-left,offset?.offsetY??0,surfaceWidth,height);
  return extraCamera;
}
