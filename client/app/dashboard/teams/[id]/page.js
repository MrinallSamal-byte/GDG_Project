'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { teamApi } from '../../../../lib/api';
import { useAuth } from '../../../../context/AuthContext';
import ChatBox from '../../../../components/ChatBox';
import TechStackBadge from '../../../../components/TechStackBadge';

export default function TeamManagementPage() {
    const { id } = useParams();
    const { user } = useAuth();
    const [team, setTeam] = useState(null);
    const [joinRequests, setJoinRequests] = useState([]);
    const [loading, setLoading] = useState(true);

    const isLeader = team?.leader?.id === user?.id;

    useEffect(() => {
        const loadTeam = async () => {
            try {
                const res = await teamApi.getById(id);
                setTeam(res.data.team);

                if (res.data.team.leader.id === user?.id) {
                    const reqRes = await teamApi.getJoinRequests(id);
                    setJoinRequests(reqRes.data.requests.filter((r) => r.status === 'pending'));
                }
            } catch (err) {
                console.error('Failed to load team:', err);
            } finally {
                setLoading(false);
            }
        };

        if (user) loadTeam();
    }, [id, user]);

    const handleApprove = async (requestId) => {
        try {
            await teamApi.approveRequest(requestId);
            setJoinRequests((prev) => prev.filter((r) => r.id !== requestId));
            const res = await teamApi.getById(id);
            setTeam(res.data.team);
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to approve.');
        }
    };

    const handleDecline = async (requestId) => {
        try {
            await teamApi.declineRequest(requestId);
            setJoinRequests((prev) => prev.filter((r) => r.id !== requestId));
        } catch (err) {
            alert('Failed to decline.');
        }
    };

    const handleRemoveMember = async (memberId) => {
        if (!confirm('Are you sure you want to remove this member?')) return;
        try {
            await teamApi.removeMember(id, memberId);
            const res = await teamApi.getById(id);
            setTeam(res.data.team);
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to remove member.');
        }
    };

    if (loading) {
        return <div className="max-w-4xl mx-auto px-4 py-8"><div className="skeleton h-96" /></div>;
    }

    if (!team) {
        return <div className="max-w-4xl mx-auto px-4 py-16 text-center"><h2>Team not found</h2></div>;
    }

    // Gather all tech stacks from members
    const allTechStacks = new Set();
    team.members?.forEach((m) => {
        m.user?.techStacks?.forEach((ts) => allTechStacks.add(ts.techName));
    });

    const coverageRoles = ['Frontend', 'Backend', 'Design', 'ML/AI', 'DevOps', 'Mobile'];
    const coveredRoles = team.members?.map((m) => m.roleInTeam) || [];

    return (
        <div className="max-w-4xl mx-auto px-4 py-8 page-enter">
            {/* Team Header */}
            <div className="card p-6 mb-6">
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <h1 className="text-2xl font-bold text-surface-900">{team.teamName}</h1>
                        <p className="text-surface-700/60">{team.event?.title}</p>
                    </div>
                    {isLeader && (
                        <span className="badge-yellow">You&apos;re the leader</span>
                    )}
                </div>

                {/* Members */}
                <h3 className="font-semibold text-surface-900 mb-3">
                    Members ({team.members?.length || 0}/{team.maxMembers})
                </h3>
                <div className="space-y-3 mb-6">
                    {team.members?.map((member) => (
                        <div key={member.id} className="flex items-center gap-3 p-3 rounded-lg bg-surface-50">
                            <div className="w-10 h-10 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-semibold">
                                {member.user?.fullName?.charAt(0)}
                            </div>
                            <div className="flex-1">
                                <p className="font-medium text-surface-900">
                                    {member.user?.fullName}
                                    {member.user?.id === team.leader?.id && (
                                        <span className="ml-2 text-xs text-yellow-600 font-semibold">👑 Leader</span>
                                    )}
                                </p>
                                <p className="text-xs text-surface-700/50">{member.roleInTeam}</p>
                                <div className="flex flex-wrap gap-1 mt-1">
                                    {member.user?.techStacks?.map((ts) => (
                                        <TechStackBadge
                                            key={ts.id}
                                            name={ts.techName}
                                            proficiency={ts.proficiency}
                                            isPrimary={ts.isPrimary}
                                        />
                                    ))}
                                </div>
                            </div>
                            {isLeader && member.user?.id !== team.leader?.id && (
                                <button
                                    onClick={() => handleRemoveMember(member.user.id)}
                                    className="text-xs text-red-600 hover:text-red-700 font-medium"
                                >
                                    Remove
                                </button>
                            )}
                        </div>
                    ))}

                    {/* Empty spots */}
                    {Array.from({ length: team.maxMembers - (team.members?.length || 0) }).map((_, i) => (
                        <div key={`empty-${i}`} className="flex items-center gap-3 p-3 rounded-lg border-2 border-dashed border-surface-200">
                            <div className="w-10 h-10 rounded-full bg-surface-100 flex items-center justify-center text-surface-700/30">
                                ?
                            </div>
                            <p className="text-sm text-surface-700/40">Open spot</p>
                        </div>
                    ))}
                </div>

                {/* Tech Stack Coverage */}
                <h3 className="font-semibold text-surface-900 mb-2">Tech Coverage</h3>
                <div className="flex flex-wrap gap-2">
                    {coverageRoles.map((role) => {
                        const covered = coveredRoles.some((r) => r && r.toLowerCase().includes(role.toLowerCase()));
                        return (
                            <span
                                key={role}
                                className={`px-3 py-1 rounded-full text-xs font-medium ${covered ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                                    }`}
                            >
                                {covered ? '✅' : '❌'} {role}
                            </span>
                        );
                    })}
                </div>
            </div>

            {/* Pending Join Requests (leader only) */}
            {isLeader && joinRequests.length > 0 && (
                <div className="card p-6 mb-6">
                    <h3 className="font-semibold text-surface-900 mb-4">Pending Join Requests</h3>
                    <div className="space-y-3">
                        {joinRequests.map((req) => (
                            <div key={req.id} className="flex items-center gap-4 p-3 rounded-lg bg-yellow-50 border border-yellow-200">
                                <div className="w-10 h-10 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-semibold">
                                    {req.user?.fullName?.charAt(0)}
                                </div>
                                <div className="flex-1">
                                    <p className="font-medium text-surface-900">{req.user?.fullName}</p>
                                    <p className="text-xs text-surface-700/50">{req.user?.collegeName}</p>
                                    {req.message && <p className="text-xs text-surface-700/70 mt-1 italic">&ldquo;{req.message}&rdquo;</p>}
                                    <div className="flex flex-wrap gap-1 mt-1">
                                        {req.user?.techStacks?.slice(0, 5).map((ts) => (
                                            <TechStackBadge key={ts.id} name={ts.techName} proficiency={ts.proficiency} isPrimary={ts.isPrimary} />
                                        ))}
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    <button onClick={() => handleApprove(req.id)} className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700">
                                        Approve
                                    </button>
                                    <button onClick={() => handleDecline(req.id)} className="px-3 py-1.5 bg-red-100 text-red-700 rounded-lg text-sm hover:bg-red-200">
                                        Decline
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Team Chat */}
            <div className="card p-6">
                <h3 className="font-semibold text-surface-900 mb-4">Team Chat</h3>
                <ChatBox teamId={parseInt(id)} />
            </div>
        </div>
    );
}
