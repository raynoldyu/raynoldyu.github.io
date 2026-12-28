import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono, Instrument_Serif } from 'next/font/google';
import { MotionConfig } from 'framer-motion';
import AmbientLayer from './components/ambient/AmbientLayer';
import Intro, { introScript } from './components/Intro';
import { profile } from './content';
import './globals.css';

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] });
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });
const instrumentSerif = Instrument_Serif({
	variable: '--font-serif',
	subsets: ['latin'],
	weight: '400',
	style: ['normal', 'italic'],
});

const title = `${profile.name}, ${profile.role} at ${profile.company}`;
const description = `${profile.name} is a ${profile.role.toLowerCase()} at ${profile.company} in ${profile.location}, and a ${profile.school} ${profile.program} graduate.`;

export const metadata: Metadata = {
	metadataBase: new URL(profile.site),
	title,
	description,
	authors: [{ name: profile.name, url: profile.site }],
	creator: profile.name,
	alternates: { canonical: '/' },
	openGraph: {
		title,
		description,
		url: profile.site,
		siteName: profile.name,
		locale: 'en_US',
		type: 'website',
	},
	twitter: { card: 'summary', title, description },
	robots: { index: true, follow: true },
};

export const viewport: Viewport = {
	themeColor: '#09090b',
	colorScheme: 'dark',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
	return (
		<html lang="en" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable}`}>
			<head>
				<script dangerouslySetInnerHTML={{ __html: introScript }} />
			</head>
			<body className="font-sans">
				<AmbientLayer />
				<Intro />
				<MotionConfig reducedMotion="user">{children}</MotionConfig>
				<div aria-hidden className="grain" />
			</body>
		</html>
	);
}
