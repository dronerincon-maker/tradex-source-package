export const researchModes = ['Historical', 'Monte Carlo', 'Forward log', 'Sources'] as const;
export type ResearchMode = typeof researchModes[number];
export type ResearchBasis = 'net' | 'gross';
export type ResearchView = {selected: string; basis: ResearchBasis; mode: ResearchMode};
const series = ['orb41', 'orb31', 'pivots', 'quantpivot'];
const slugs: Record<ResearchMode, string> = {Historical:'historical', 'Monte Carlo':'monte-carlo', 'Forward log':'forward-log', Sources:'sources'};
export const defaultResearchView: ResearchView = {selected:'orb41', basis:'net', mode:'Historical'};

export function readResearchView(search: string): ResearchView {
  const params = new URLSearchParams(search);
  const selected = params.get('series') || '';
  return {
    selected: series.includes(selected) ? selected : defaultResearchView.selected,
    basis: params.get('basis') === 'gross' ? 'gross' : 'net',
    mode: researchModes.find(mode => slugs[mode] === params.get('research')) || 'Historical',
  };
}

/** Shared URLs contain only public view choices, never application answers or local logs. */
export function researchViewUrl(base: string, view: ResearchView, share = false): string {
  const url = new URL(base);
  if (share) {
    const theme = url.searchParams.get('theme');
    url.search = '';
    if (theme === 'dark' || theme === 'light') url.searchParams.set('theme', theme);
    url.hash = 'backtests';
  }
  url.searchParams.set('series', view.selected);
  url.searchParams.set('basis', view.basis);
  url.searchParams.set('research', slugs[view.mode]);
  return url.href;
}
