import page from './+page.yaml';

export const prerender = true;

export const load = ({ data }) => {
	return {
		...page,
		...data,
		// the fly-in would slide the scans off the background grid
		flyUp: false,
		// the page draws its own grid-aligned nav and footer
		nav: false,
		footer: false
	};
};
