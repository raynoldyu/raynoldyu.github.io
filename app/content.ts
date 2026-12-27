const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec'] as const;

type Month = (typeof months)[number];

export type YearMonth = { month: Month; year: number };

type ExternalUrl = `https://${string}`;

export type Experience = {
	company: string;
	logo: `/${string}.${'png' | 'svg'}` | null;
	role: string;
	location: string;
	start: YearMonth;
	end: YearMonth | 'Present';
	summary: readonly [string, ...string[]];
	url: ExternalUrl;
};

export type Project = {
	title: string;
	description: string;
	image: `/${string}.png`;
	imageSize: { width: number; height: number };
	tech: readonly string[];
	url: ExternalUrl;
};

export const profile = {
	name: 'Raynold Yu',
	firstName: 'Raynold',
	lastName: 'Yu',
	role: 'Software Engineer',
	company: 'Amazon',
	location: 'Toronto, ON',
	timeZone: 'America/Toronto',
	school: 'University of Waterloo',
	program: 'Management Engineering',
	classOf: 2026,
	email: 'raynolduy@gmail.com',
	site: 'https://raynoldyu.vercel.app',
	links: {
		github: 'https://github.com/raynoldyu',
		linkedin: 'https://linkedin.com/in/raynold-yu/',
	},
} as const;

export const sections = [
	{ id: 'experience', label: 'Experience' },
	{ id: 'projects', label: 'Projects' },
] as const;

export type SectionId = (typeof sections)[number]['id'];

export const experiences: readonly Experience[] = [
	{
		company: 'Amazon',
		logo: '/amazon_icon.svg',
		role: 'Software Development Engineer',
		location: 'Toronto, ON',
		start: { month: 'Jun', year: 2026 },
		end: 'Present',
		summary: ['Building privacy-safe data sharing for Amazon Ads measurement partners.'],
		url: 'https://advertising.amazon.com/',
	},
	{
		company: 'Magnet Forensics',
		logo: '/magnet_logo.png',
		role: 'Software Engineer Intern',
		location: 'Atlanta, GA',
		start: { month: 'Sept', year: 2025 },
		end: { month: 'Dec', year: 2025 },
		summary: ['Built tools for digital investigations.'],
		url: 'https://www.magnetforensics.com/resources/acquiring-and-analyzing-cloud-data-in-magnet-axiom/',
	},
	{
		company: 'AutoTrader.ca',
		logo: '/autotraderca_logo.png',
		role: 'Software Engineer Intern',
		location: 'Toronto, ON',
		start: { month: 'Jan', year: 2025 },
		end: { month: 'Apr', year: 2025 },
		summary: [
			'Made car search faster and more reliable for millions of users.',
			'Worked on the DealerTracker team to improve e-contracts and loan applications.',
		],
		url: 'https://go.trader.ca/trader-corporation-acquires-dealertrack-canada/',
	},
	{
		company: 'Bosda Inc',
		logo: '/bosda_internationnal_inc_logo.png',
		role: 'Software Engineer Intern',
		location: 'Aurora, ON',
		start: { month: 'May', year: 2024 },
		end: { month: 'Aug', year: 2024 },
		summary: [
			'Helped build and support CRM and order management systems used by supply chain teams.',
			'Improved system speed and made troubleshooting easier.',
		],
		url: 'https://bosda.com/',
	},
	{
		company: 'Safuture Inc',
		logo: '/safuture_inc_logo.png',
		role: 'Software Developer Intern',
		location: 'Oakville, ON',
		start: { month: 'Sept', year: 2023 },
		end: { month: 'Dec', year: 2023 },
		summary: [
			'Created tools to process and update large amounts of data quickly.',
			'Made it easier for users to access and use information for GIS applications.',
		],
		url: 'https://safuture.net/',
	},
	{
		company: 'Ford Motor',
		logo: '/ford_motor_company_logo.png',
		role: 'Software Automation Developer Intern',
		location: 'Oakville, ON',
		start: { month: 'Jan', year: 2023 },
		end: { month: 'Apr', year: 2023 },
		summary: ['Built and improved software for connected vehicles.', 'Automated deployments to speed up releases.'],
		url: 'https://www.ford.com/support/category/fordpass/fordpass-connect-wifi-hotspot/',
	},
	{
		company: 'Globalfaces Direct',
		logo: '/globalfaces_direct_logo.png',
		role: 'Application Developer Intern',
		location: 'Toronto, ON',
		start: { month: 'May', year: 2022 },
		end: { month: 'Aug', year: 2022 },
		summary: [
			'Maintained a mobile fundraising app used by donor acquisition teams.',
			'Streamlined app performance and integrated automated deployment pipelines.',
		],
		url: 'https://globalfacesdirect.com/',
	},
];

export const projects: readonly Project[] = [
	{
		title: 'DormSwipe Student Housing App',
		description: 'A new way to sublet and find housing for students and landlords.',
		image: '/dormswipe.png',
		imageSize: { width: 1880, height: 793 },
		tech: ['React', 'Firebase', 'Node.js', 'MySQL'],
		url: 'https://github.com/raynoldyu/Student-Housing-Web-App',
	},
	{
		title: 'Stock Gains Predictor',
		description: 'A tool to predict stock gains using data science and machine learning.',
		image: '/stockpredictor.png',
		imageSize: { width: 1801, height: 756 },
		tech: ['Python', 'yfinance', 'xgboost', 'scikit-learn', 'streamlit'],
		url: 'https://github.com/AdrielDeVera/mse436',
	},
];

export type HobbyId = 'mcu' | 'tcg' | 'skiing' | 'running' | 'noodles';

export type Hobby = { id: HobbyId; title: string; kicker: string; line: string; cursor: string };

export const hobbiesIntro = 'Hooked back into the MCU, into TCGs, skiing, running and trying noodles.';

export const hobbies: readonly Hobby[] = [
	{ id: 'mcu', title: 'Hooked back into the MCU', kicker: 'MCU', line: 'I got pulled right back in. Go on, give it a snap.', cursor: 'Snap' },
	{ id: 'tcg', title: 'Into TCGs', kicker: 'TCGs', line: 'So I made a card of myself. Tilt it, then flip it.', cursor: 'Flip' },
	{ id: 'skiing', title: 'Out on the slopes', kicker: 'Skiing', line: 'Cold air and fresh snow. Carve a line through it.', cursor: 'Carve' },
	{ id: 'running', title: 'Out for a run', kicker: 'Running', line: 'One foot in front of the other. Keep scrolling to follow the route.', cursor: 'Scroll' },
	{ id: 'noodles', title: 'Trying new noodles', kicker: 'Noodles', line: 'Every new bowl is worth a try. Pull the chopsticks up.', cursor: 'Pull' },
];

export function experienceId(experience: Experience): string {
	return `exp-${experience.company.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
}

function monthCount({ month, year }: YearMonth): number {
	return year * 12 + months.indexOf(month);
}

const firstStart = experiences.map((e) => e.start).reduce((a, b) => (monthCount(a) <= monthCount(b) ? a : b));

export function yearsBuilding(now: Date): number {
	return Math.floor((now.getFullYear() * 12 + now.getMonth() - monthCount(firstStart)) / 12);
}

export const stats = {
	companies: new Set(experiences.map((e) => e.company)).size,
	cities: new Set(experiences.map((e) => e.location)).size,
	internships: experiences.filter((e) => /\bIntern\b/.test(e.role)).length,
} as const;

export function formatYearMonth({ month, year }: YearMonth): string {
	return `${month} ${year}`;
}

export function formatRange(start: YearMonth, end: Experience['end']): string {
	return `${formatYearMonth(start)} – ${end === 'Present' ? 'Present' : formatYearMonth(end)}`;
}
