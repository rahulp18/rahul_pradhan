import {
  DEFAULT_PHASE,
  NIGHT_WRAP_PHASE,
  PHASES,
  PHASE_MODE,
  PHASE_START_HOURS,
  THEME_STORAGE_KEY,
} from "./phases";

/**
 * Self-contained ES5 IIFE run synchronously from `<head>`, before first paint.
 * Generated from the shared constants so it cannot drift from `resolveTheme`.
 * Contract: sets `data-phase`, toggles `.dark`, sets `color-scheme` on <html>;
 * on any error falls back to the default phase, light.
 */
export const NO_FLASH_SCRIPT = `(function(){var d=document.documentElement;try{var K=${JSON.stringify(
  THEME_STORAGE_KEY,
)},P=${JSON.stringify(PHASES)},T=${JSON.stringify(
  PHASE_START_HOURS,
)},M=${JSON.stringify(PHASE_MODE)},p="auto";try{var s=localStorage.getItem(K);if(s)p=s}catch(e){}if(p!=="auto"&&p!=="light"&&p!=="dark"&&P.indexOf(p)<0)p="auto";var h=new Date().getHours(),f=${JSON.stringify(
  NIGHT_WRAP_PHASE,
)},i;for(i=0;i<T.length;i++)if(h>=T[i][1])f=T[i][0];var m=M[f];if(p==="light"||p==="dark")m=p;else if(p!=="auto"){f=p;m=M[p]}d.setAttribute("data-phase",f);if(m==="dark")d.classList.add("dark");else d.classList.remove("dark");d.style.colorScheme=m}catch(e){d.setAttribute("data-phase",${JSON.stringify(
  DEFAULT_PHASE,
)});d.classList.remove("dark")}})()`;
