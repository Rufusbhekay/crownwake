// Scope the shared frame to the 16 Pro screen size in CSS pixels. Some
// browsers keep portrait screen dimensions even after a landscape turn.
export function usesFullGameFrame(width,height){
  return Math.min(width,height)===402 && Math.max(width,height)===874;
}

// Reset only the page scroll. The intentional left safe-area extension
// belongs to CSS, and browser zoom and nested editor scrolling stay intact.
export function resetFrameScroll(page){
  if(!page.scrollX || page.innerWidth<=page.innerHeight || page.visualViewport?.scale>1.01)return;
  page.scrollTo(0,page.scrollY);
}

// The visual viewport can move separately from the layout viewport. Do
// not follow deliberate browser pinch zoom, or stale portrait dimensions.
export function landscapeOffset(page){
  const visual=page.visualViewport;
  if(!visual || visual.width<=visual.height || page.innerWidth<=page.innerHeight ||
     Math.abs(visual.scale-1)>.01)return 0;
  return visual.offsetLeft || 0;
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
