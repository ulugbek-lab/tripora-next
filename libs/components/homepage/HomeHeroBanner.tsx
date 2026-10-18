import React, { ReactNode } from 'react';
import Image from 'next/image';
import { Stack } from '@mui/material';

const HomeHeroBanner = ({ children }: { children: ReactNode }) => (
	<Stack component="header" className="tripora-home-header home-hero-static">
		<Image
			className="home-hero-image"
			src="/img/travel/home-maldives.webp"
			alt=""
			fill
			priority
			sizes="100vw"
			quality={95}
		/>
		{children}
	</Stack>
);
export default HomeHeroBanner;
