import React, { useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Alert, Button, CircularProgress } from '@mui/material';
import { useReactiveVar } from '@apollo/client';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import { userVar } from '../../apollo/store';
import { getJwtToken } from '../../libs/auth';
import { MemberType } from '../../libs/enums/member.enum';
import withLayoutMyPage from '../../libs/components/layout/LayoutMyPage';
import MessagesInbox from '../../libs/components/messaging/MessagesInbox';

export const getStaticProps = async ({ locale }: { locale: string }) => ({
	props: {
		...(await serverSideTranslations(locale, ['common'], {
			...require('../../next-i18next.config'),
			reloadOnPrerender: process.env.NODE_ENV === 'development',
		})),
	},
});
function MessagesPage() {
	const { t } = useTranslation('common');
	const user = useReactiveVar(userVar);
	const router = useRouter();
	const [mounted, setMounted] = useState(false);
	useEffect(() => {
		setMounted(true);
	}, []);
	return (
		<main id="my-page" className="tripora-messages-page">
			<Head>
				<title>{`${t('messaging.title')} | Tripora`}</title>
			</Head>
			<header className="messaging-page-heading">
				<h1>{t('messaging.title')}</h1>
				<p>{t('messaging.description')}</p>
			</header>
			{!mounted || !router.isReady || (!user._id && getJwtToken()) ? (
				<div className="messaging-state" role="status">
					<CircularProgress size={26} />
					<span>{t('messaging.loading')}</span>
				</div>
			) : !user._id ? (
				<div className="messaging-state">
					<Alert severity="info">{t('messaging.signIn')}</Alert>
					<Button
						component={Link}
						href={`/account/join?referrer=${encodeURIComponent(router.asPath)}`}
						variant="contained"
					>
						{t('authPage.signIn')}
					</Button>
				</div>
			) : ![MemberType.USER, MemberType.AGENT].includes(user.memberType as MemberType) ? (
				<Alert severity="info">{t('messaging.roleRestricted')}</Alert>
			) : (
				<MessagesInbox key={user._id} />
			)}
		</main>
	);
}
export default withLayoutMyPage(MessagesPage);
