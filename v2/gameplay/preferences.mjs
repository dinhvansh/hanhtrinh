const key="kenny-world-preferences";
const limits={sensitivity:[.5,1.8],master:[0,1],music:[0,1],sfx:[0,1]};
export function loadPreferences(storage) {
  let saved={};
  try{saved=JSON.parse(storage.getItem(key))??{}}catch{}
  const state={sensitivity:1,quality:"auto",reduce:false,master:.55,music:.35,sfx:.7};
  function set(name,value) {
    if(Object.hasOwn(limits,name)){
      const [min,max]=limits[name],n=Number(value);
      if(Number.isFinite(n))state[name]=Math.max(min,Math.min(max,n));
    }else if(name==="quality"&&["auto","low","high"].includes(value))state.quality=value;
    else if(name==="reduce")state.reduce=value===true;
  }
  for(const [name,value] of Object.entries(saved))set(name,value);
  return {state,update(name,value){set(name,value);try{storage.setItem(key,JSON.stringify(state))}catch{}}};
}
