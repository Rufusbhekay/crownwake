export const COIN_KEY="builtin:coin-v3";

export const COIN_DROP_LIMIT=9;

export const coinDefaults={
  coinDropMin:1,coinDropMax:2,coinDropSpacing:1,coinThickness:1,coinShading:100,
  coinBounceHeight:.8,coinBounceRate:1,coinBounceCount:3,
  coinMagnetRange:5,coinPickupRange:.9,coinMagnetSpeed:8,coinShowRanges:false,
  coinSpinSpeed:360,coinLifetime:60,coinValue:1
};

export const coinBounds={
  coinDropMin:[0,COIN_DROP_LIMIT],coinDropMax:[0,COIN_DROP_LIMIT],coinDropSpacing:[0,5],coinThickness:[.1,3],coinShading:[0,100],
  coinBounceHeight:[.1,2],coinBounceRate:[.25,3],coinBounceCount:[0,8],
  coinMagnetRange:[0,30],coinPickupRange:[0,4],coinMagnetSpeed:[1,20],
  coinSpinSpeed:[0,1080],coinLifetime:[5,180],coinValue:[1,100]
};

export function rollCoinDropCount(min,max,random=Math.random){
  const low=Math.max(0,Math.min(COIN_DROP_LIMIT,Math.round(min)));
  const high=Math.max(low,Math.min(COIN_DROP_LIMIT,Math.round(max)));
  return low+Math.floor(random()*(high-low+1));
}

// Keep all carried value while bounding the number of physical coin models.
export function coinDropValues(baseCount,coinValue,carriedValue,maxModels=12){
  const base=Math.max(0,Math.floor(baseCount)),value=Math.max(1,coinValue),carried=Math.max(0,carriedValue||0);
  const total=base*value+carried;
  if(total<=0)return [];
  const count=Math.min(maxModels,Math.max(base,Math.ceil(total/value)));
  const whole=Math.floor(total/count),remainder=total-whole*count;
  return Array.from({length:count},(_,i)=>whole+(i<remainder?1:0));
}

// Larger physical drops spread over a wider area, bounded by the model limit.
export function coinScatterScale(spacing,count){
  return Math.max(0,spacing)*Math.sqrt(Math.max(1,Math.min(12,count))/2);
}
