// Leaflet does not redraw for paper: print the map at its screen size, scaled to the page (print.css), or leave it out when it is hidden.
export const printMap=el=>addEventListener('beforeprint',()=>{
 const {width:w,height:h}=el.getBoundingClientRect(),css=document.documentElement.style,set=(k,v)=>css.setProperty(`--print-map${k}`,v);
 set('',w&&h?'block':'none');set('-w',`${w}px`);set('-h',`${h}px`);set('-fit',w&&h?Math.min(1,640/w,480/h):1);
});
