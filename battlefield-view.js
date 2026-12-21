// Draw the strip beyond the layout viewport without changing the camera used
// for taps, world labels, spawn checks or the editor. Preserve shake and tilt.
export function renderCamera(camera, extraCamera, width, height, left, surfaceWidth){
  if(surfaceWidth===width && !left)return camera;
  const offset=camera.view?.enabled ? camera.view : null;
  extraCamera.copy(camera,false);
  extraCamera.setViewOffset(width,height,(offset?.offsetX??0)-left,offset?.offsetY??0,surfaceWidth,height);
  return extraCamera;
}
