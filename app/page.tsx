import CommandLayer from './components/command/CommandLayer';
import ContactSection from './components/ContactSection';
import Cursor from './components/Cursor';
import ExperienceSection from './components/ExperienceSection';
import Footer from './components/Footer';
import HeroSection from './components/HeroSection';
import Manifesto from './components/Manifesto';
import Nav from './components/Nav';
import ProjectsSection from './components/ProjectsSection';

export default function Home() {
	return (
		<CommandLayer>
			<a
				href="#experience"
				className="sr-only z-50 rounded-full bg-zinc-50 px-4 py-2 text-sm font-medium text-ink focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
			>
				Skip to content
			</a>
			<Nav />
			<main>
				<HeroSection />
				<Manifesto />
				<ExperienceSection />
				<ProjectsSection />
				<ContactSection />
			</main>
			<Footer />
			<Cursor />
		</CommandLayer>
	);
}
