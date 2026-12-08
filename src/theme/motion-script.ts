/**
 * Self-contained ES5 IIFE run synchronously from `<head>`, before first paint.
 *
 * It arms the motion system by adding `js-motion` to <html>. Everything the
 * motion layer hides - scroll reveals, the hero entrance - is gated on that
 * class, so the hidden start state is painted on the very first frame and a
 * reader never sees content flash in and then disappear to animate.
 *
 * The timeout is the failsafe that makes arming it safe at all. If the client
 * bundle never runs - JS blocked mid-flight, a hydration error, a bad network -
 * nothing would ever set `data-revealed` and the page would stay blank forever.
 * `SiteMotion` marks itself ready on mount; if that mark has not appeared by
 * the deadline the class comes back off and every gated rule stops applying,
 * leaving the plain, fully visible page.
 */
export const MOTION_GRACE_MS = 2500;

export const MOTION_SCRIPT = `(function(){var d=document.documentElement;try{d.classList.add("js-motion");setTimeout(function(){if(!d.hasAttribute("data-motion-ready"))d.classList.remove("js-motion")},${MOTION_GRACE_MS})}catch(e){try{d.classList.remove("js-motion")}catch(e2){}}})()`;
