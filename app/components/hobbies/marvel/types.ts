export type ChapterId = 'infinity-war' | 'endgame' | 'doomsday';

export type Palette = {
	/** CSS background for the full scene behind this chapter. */
	wash: string;
	/** Tab and caption accent. */
	accent: string;
};

export type MarvelChapter = {
	id: ChapterId;
	film: string;
	year: number;
	palette: Palette;
	caption: string;
};

export type ChapterArtProps = {
	chapter: MarvelChapter;
	/** Reduced motion: no dust, portals or loops. Interactions become instant state toggles. */
	still: boolean;
	/** This chapter is selected and the scene is on screen. Run canvases and loops only while true. */
	live: boolean;
};
