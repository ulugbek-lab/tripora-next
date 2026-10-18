import React from 'react';
import LuggageOutlinedIcon from '@mui/icons-material/LuggageOutlined';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import PersonAddAltOutlinedIcon from '@mui/icons-material/PersonAddAltOutlined';
import { Avatar, Button, Stack } from '@mui/material';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import { useTranslation } from 'next-i18next';
import { useReactiveVar } from '@apollo/client';
import MessageAgentButton from '../messaging/MessageAgentButton';
import { userVar } from '../../../apollo/store';
import { MemberType } from '../../enums/member.enum';
import { Member } from '../../types/member/member';
import { packageImageUrl } from '../travelPackage/TravelPackageCard';

const TEMP_AGENT_CONTACT = { email: 'agent@tripora.com' };
const MemberMenu = ({ member, busy, onFollow }: { member: Member; busy: boolean; onFollow: () => void }) => {
	const { t } = useTranslation('common');
	const user = useReactiveVar(userVar);
	const name = member.memberFullName || member.memberNick || t('agents.member');
	const followed = Boolean(member.meFollowed?.[0]?.myFollowing);
	if (member.memberType === MemberType.AGENT) {
		const stats = [
			{ label: 'agents.travelPackages', value: member.memberPackages ?? 0, Icon: LuggageOutlinedIcon },
			{ label: 'agents.likes', value: member.memberLikes ?? 0, Icon: FavoriteBorderIcon },
			{ label: 'agents.views', value: member.memberViews ?? 0, Icon: VisibilityOutlinedIcon },
			{ label: 'agents.followers', value: member.memberFollowers ?? 0, Icon: PeopleOutlineIcon },
			{ label: 'agents.followings', value: member.memberFollowings ?? 0, Icon: PersonAddAltOutlinedIcon },
		];
		return (
			<section className="agent-profile-card">
				<div className="agent-profile-top">
					<Avatar
						className="agent-profile-image"
						variant="rounded"
						src={member.memberImage ? packageImageUrl(member.memberImage) : undefined}
						alt={name}
					>
						{name.charAt(0)}
					</Avatar>
					<div className="agent-profile-information">
						<span className="agent-profile-eyebrow">{t('agents.agent')}</span>
						<h1>{name}</h1>
						<p className="agent-profile-username">@{member.memberNick}</p>
						{member.memberAddress && (
							<p className="agent-profile-location">
								<LocationOnOutlinedIcon fontSize="small" />
								{member.memberAddress}
							</p>
						)}
					</div>
					<div className="agent-profile-actions">
						{member.memberPhone && (
							<Button
								component="a"
								href={`tel:${member.memberPhone.replace(/[^+\d]/g, '')}`}
								variant="contained"
								startIcon={<PhoneOutlinedIcon />}
							>
								<span>
									{t('agents.callAgent')}
									<small>{member.memberPhone}</small>
								</span>
							</Button>
						)}
						<Button
							component="a"
							href={`mailto:${TEMP_AGENT_CONTACT.email}`}
							variant="outlined"
							startIcon={<EmailOutlinedIcon />}
						>
							<span>
								{t('agents.sendEmail')}
								<small>{TEMP_AGENT_CONTACT.email}</small>
							</span>
						</Button>
						<MessageAgentButton
							className="agent-profile-message"
							memberId={member._id}
							memberType={member.memberType}
							variant="outlined"
						/>
						{member._id !== user._id && (
							<Button className="agent-profile-follow" variant="text" disabled={busy} onClick={onFollow}>
								{t(followed ? 'agents.unfollow' : 'agents.follow')}
							</Button>
						)}
					</div>
				</div>
				<div className="agent-profile-stats">
					{stats.map(({ label, value, Icon }) => (
						<div key={label}>
							<Icon aria-hidden="true" />
							<strong>{value}</strong>
							<span>{t(label)}</span>
						</div>
					))}
				</div>
				{member.memberDesc && (
					<div className="agent-profile-about">
						<h2>{t('agents.about')}</h2>
						<p>{member.memberDesc}</p>
					</div>
				)}
			</section>
		);
	}
	return (
		<section className="profile-overview">
			<div className="profile-information">
				<Stack className="profile-identity">
					<Avatar src={member.memberImage ? packageImageUrl(member.memberImage) : undefined} alt={name}>
						{name.charAt(0)}
					</Avatar>
					<div>
						<span className="agent-role">
							{t(member.memberType === MemberType.ADMIN ? 'agents.admin' : 'agents.member')}
						</span>
						<h1>{name}</h1>
						{member.memberAddress && (
							<p className="agent-location">
								<LocationOnOutlinedIcon fontSize="small" />
								{member.memberAddress}
							</p>
						)}
					</div>
				</Stack>
				<div className="profile-stats">
					<span>
						<b>{member.memberPackages ?? 0}</b>
						{t('agents.travelPackages')}
					</span>
					<span>
						<b>{member.memberFollowers ?? 0}</b>
						{t('agents.followers')}
					</span>
					<span>
						<b>{member.memberFollowings ?? 0}</b>
						{t('agents.followings')}
					</span>
					<span>
						<b>{member.memberLikes ?? 0}</b>
						{t('agents.likes')}
					</span>
					<span>
						<b>{member.memberViews ?? 0}</b>
						{t('agents.views')}
					</span>
				</div>
				{member.memberDesc && (
					<div className="profile-about">
						<h2>{t('agents.about')}</h2>
						<p>{member.memberDesc}</p>
					</div>
				)}
			</div>
			<Stack className="profile-actions">
				{member._id !== user._id && (
					<Button variant="outlined" disabled={busy} onClick={onFollow}>
						{t(followed ? 'agents.unfollow' : 'agents.follow')}
					</Button>
				)}
				<MessageAgentButton memberId={member._id} memberType={member.memberType} />
			</Stack>
		</section>
	);
};
export default MemberMenu;
