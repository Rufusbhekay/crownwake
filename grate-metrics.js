export const GRATE_HALF=3.6;
export const GRATE_BASE_CELLS=24;
const base=GRATE_BASE_CELLS,pitch=6.856/base;
export function panelSize(width,gap,nx,nz,whole=false,boxUnits=8){
  const ratio=(GRATE_HALF-width-gap)/3.5,step=pitch*ratio;
  const margin=width+gap+Math.min(.088*ratio,boxUnits*step*.09);
  const hx=whole?nx*step/2+margin:GRATE_HALF+(nx-base)*step/2;
  const hz=whole?nz*step/2+margin:GRATE_HALF+(nz-base)*step/2;
  const dx=hx-GRATE_HALF,dz=hz-GRATE_HALF;
  return {ratio,step,dx,dz,hx,hz};
}
