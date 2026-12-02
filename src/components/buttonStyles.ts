// One set of button styles so the hero, About and Contact calls to action look like they belong together.
// primary = the one thing you want people to do, secondary = a real but lesser action, ghost = a quiet link.
const base =
    'inline-flex items-center justify-center gap-2 whitespace-nowrap h-12 px-6 rounded-xl font-medium transition-all ' +
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950';

export const buttonPrimary = `${base} bg-indigo-600 text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500`;
export const buttonSecondary = `${base} border border-slate-600 bg-slate-900/40 text-slate-100 backdrop-blur-sm hover:border-slate-400 hover:bg-slate-800/60`;
export const buttonGhost = `${base} px-3 text-slate-300 hover:text-white`;

// Smaller versions for dense places such as project cards.
const compact = 'h-9 px-3.5 text-sm';
export const buttonSecondaryCompact = `${buttonSecondary} ${compact}`;
export const buttonPrimaryCompact = `${buttonPrimary} ${compact} shadow-none`;
