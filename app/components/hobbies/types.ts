import type { MotionValue } from 'framer-motion';
import type { Hobby } from '../../content';

export type SceneProps = {
	hobby: Hobby;
	still: boolean;
	progress: MotionValue<number>;
};
