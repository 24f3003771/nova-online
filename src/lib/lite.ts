/* Lite mode: <html data-lite> keeps every animation but thins out the ambient extras.
   It is set before first paint on weak hardware, or later by PerfGuard if frames run slow. */

export const isLite = () => typeof document !== 'undefined' && 'lite' in document.documentElement.dataset

export const enableLite = () => {
  document.documentElement.dataset.lite = ''
}

/** Runs inline in <head>, so weak devices never start in the heavier mode. */
export const LITE_BOOT = `(function(){try{var n=navigator,c=n.connection||{};if((n.deviceMemory&&n.deviceMemory<=3)||(n.hardwareConcurrency&&n.hardwareConcurrency<=4)||c.saveData||/(^|-)2g$/.test(c.effectiveType||''))document.documentElement.dataset.lite=''}catch(e){}})()`
