/**
 * Self-contained ES5 IIFE run synchronously from `<head>`, before first paint.
 *
 * It arms scroll-triggered motion by adding `js-motion` to <html>. Only the
 * career bars use it: they wait at zero width until the chart is seen, and
 * setting the class this early means they are never drawn full length first.
 *
 * The timeout is the failsafe that makes arming it safe. If the client bundle
 * never runs - JS blocked mid-flight, a hydration error, a bad network - nothing
 * would ever set `data-revealed` and the bars would stay at zero. `SiteMotion`
 * marks itself ready on mount; if that mark has not appeared by the deadline
 * the class comes back off and the bars are simply there.
 */
export const MOTION_GRACE_MS = 2500;

export const MOTION_SCRIPT = `(function(){var d=document.documentElement;try{d.classList.add("js-motion");setTimeout(function(){if(!d.hasAttribute("data-motion-ready"))d.classList.remove("js-motion")},${MOTION_GRACE_MS})}catch(e){try{d.classList.remove("js-motion")}catch(e2){}}})()`;
